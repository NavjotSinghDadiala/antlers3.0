import { AppError } from "@/lib/api/response";
import { isAuthorizedAdminEmail } from "@/lib/auth/admin-allowlist.server";
import { AuthenticatedSession, getServerSession } from "@/lib/auth/session";
import { UserRole } from "@/types/domain";

export async function requireAuth(options?: {
  requireVerifiedEmail?: boolean;
}): Promise<AuthenticatedSession> {
  const session = await getServerSession();
  if (!session) {
    throw new AppError("Authentication required.", 401, "UNAUTHORIZED");
  }

  if (options?.requireVerifiedEmail && !session.emailVerified) {
    throw new AppError(
      "Please verify your email address before performing this action.",
      403,
      "EMAIL_NOT_VERIFIED"
    );
  }

  return session;
}

export async function requireAdmin(): Promise<AuthenticatedSession> {
  const session = await requireAuth({ requireVerifiedEmail: true });

  if (!session.isAdmin || !(await isAuthorizedAdminEmail(session.email))) {
    throw new AppError(
      "Administrator access is restricted to authorized Antlers administrators.",
      403,
      "ADMIN_FORBIDDEN"
    );
  }

  return session;
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<AuthenticatedSession> {
  const session = await requireAuth({ requireVerifiedEmail: true });

  if (allowedRoles.includes("ADMIN") && session.isAdmin) {
    return session;
  }

  if (!allowedRoles.includes(session.role)) {
    throw new AppError(
      "You do not have permission to access this resource.",
      403,
      "FORBIDDEN"
    );
  }

  return session;
}
