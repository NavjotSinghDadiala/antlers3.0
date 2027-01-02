import { cache } from "react";
import { cookies } from "next/headers";
import { isAuthorizedAdminEmail } from "@/lib/auth/admin-allowlist.server";
import { getAdminAuth, getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { UserRole } from "@/types/domain";

const SESSION_COOKIE_NAME =
  process.env.SESSION_COOKIE_NAME || "antlers_session";
const SESSION_MAX_AGE_DAYS = Number(
  process.env.SESSION_COOKIE_MAX_AGE_DAYS || "5"
);

export interface AuthenticatedSession {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;
  role: UserRole;
  isAdmin: boolean;
}

function normalizeRole(raw: unknown): UserRole {
  const upper = String(raw ?? "USER").toUpperCase();
  if (upper === "ADMIN" || upper === "MODERATOR") {
    return upper;
  }
  return "USER";
}

export async function createSessionCookieFromIdToken(idToken: string) {
  const adminAuth = getAdminAuth();
  const decoded = await adminAuth.verifyIdToken(idToken, true);

  // Enforce Google Sign-In only
  if (decoded.firebase?.sign_in_provider !== "google.com") {
    throw new Error("GOOGLE_PROVIDER_REQUIRED");
  }

  if (!decoded.email_verified) {
    throw new Error("VERIFIED_EMAIL_REQUIRED");
  }

  // Require recent sign-in (within 5 minutes) before minting a long-lived session cookie
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (nowSeconds - decoded.auth_time > 5 * 60) {
    throw new Error("RECENT_AUTH_REQUIRED");
  }

  const expiresInMs = SESSION_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  const sessionCookie = await adminAuth.createSessionCookie(idToken, {
    expiresIn: expiresInMs,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(expiresInMs / 1000),
  });

  return decoded;
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Verifies the HTTP-only Firebase session cookie strictly on the server.
 * Wrapped in React.cache() so RootLayout + page loaders share one verified
 * session and one Firestore user read per HTTP request (cuts reads by 50%).
 * Never trusts client headers (e.g. x-user-id / x-user-role) or localStorage.
 */
export const getServerSession = cache(
  async (): Promise<AuthenticatedSession | null> => {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    return null;
  }

  try {
    const adminAuth = getAdminAuth();
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);

    const userSnap = await getAdminDb().collection("users").doc(decoded.uid).get();
    const userData = userSnap.exists ? userSnap.data() : undefined;

    if (String(userData?.status ?? "ACTIVE").toUpperCase() === "BANNED") {
      return null;
    }

    const email = (decoded.email ?? "").trim().toLowerCase();
    const emailVerified = Boolean(decoded.email_verified);
    const isAdmin = emailVerified && (await isAuthorizedAdminEmail(email));
    const role: UserRole = isAdmin ? "ADMIN" : normalizeRole(decoded.role ?? userData?.role) === "MODERATOR" ? "MODERATOR" : "USER";
    const displayName =
      (typeof userData?.displayName === "string" && userData.displayName) ||
      (typeof decoded.name === "string" && decoded.name) ||
      (email.split("@")[0] || "Antlers Member");
    const photoURL =
      (typeof userData?.photoURL === "string" && userData.photoURL) ||
      (typeof decoded.picture === "string" && decoded.picture) ||
      null;

    return {
      uid: decoded.uid,
      email,
      displayName,
      photoURL,
      emailVerified,
      role,
      isAdmin,
    };
  } catch {
    return null;
  }
});
