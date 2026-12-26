import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import {
  clearSessionCookie,
  createSessionCookieFromIdToken,
  getServerSession,
} from "@/lib/auth/session";
import { getAdminAuth, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { syncAuthenticatedUserProfile } from "@/features/authentication/services/user-sync.server";

const createSessionSchema = z.object({
  idToken: z.string().min(20, "Valid Firebase ID token is required."),
});

export async function GET() {
  try {
    const session = await getServerSession();
    return apiSuccess({
      authenticated: Boolean(session),
      user: session,
    });
  } catch (error) {
    return apiError(error);
  }
}

function getClientIdentifier(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await enforceRateLimit({
      scope: "auth-session",
      identifier: getClientIdentifier(request),
      limit: 30,
      windowSeconds: 600,
    });

    if (!isFirebaseAdminConfigured()) {
      throw new AppError(
        "Authentication backend is not configured yet.",
        503,
        "AUTH_UNAVAILABLE"
      );
    }

    const { idToken } = await parseJsonBody(request, createSessionSchema);
    let decoded;
    try {
      decoded = await createSessionCookieFromIdToken(idToken);
    } catch (err) {
      if (err instanceof Error && err.message === "GOOGLE_PROVIDER_REQUIRED") {
        throw new AppError(
          "Antlers supports Google Sign-In only.",
          403,
          "GOOGLE_PROVIDER_REQUIRED"
        );
      }
      if (err instanceof Error && err.message === "VERIFIED_EMAIL_REQUIRED") {
        throw new AppError(
          "A verified Google email address is required.",
          403,
          "VERIFIED_EMAIL_REQUIRED"
        );
      }
      if (err instanceof Error && err.message === "RECENT_AUTH_REQUIRED") {
        throw new AppError(
          "Recent sign-in is required to establish a session.",
          401,
          "RECENT_AUTH_REQUIRED"
        );
      }
      throw new AppError("Invalid or expired authentication token.", 401, "INVALID_TOKEN");
    }

    const userProfile = await syncAuthenticatedUserProfile(decoded);

    return apiSuccess(
      { user: userProfile },
      "Session established.",
      201
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getServerSession();
    if (session && isFirebaseAdminConfigured()) {
      await getAdminAuth().revokeRefreshTokens(session.uid);
    }
    await clearSessionCookie();
    return apiSuccess({ loggedOut: true }, "Signed out successfully.");
  } catch (error) {
    return apiError(error);
  }
}
