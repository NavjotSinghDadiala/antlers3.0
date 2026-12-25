import type { UserRole, UserStatus } from "@/types/domain";

export interface AuthenticatedUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;
  role: UserRole;
  status: UserStatus;
  legacyUserId?: string;
}

export interface GoogleAuthResult {
  success: boolean;
  redirected?: boolean;
  error?: string;
}
