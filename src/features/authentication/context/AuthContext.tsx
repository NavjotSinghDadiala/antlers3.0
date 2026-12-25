"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  consumePendingReturnTo,
  persistPendingReturnTo,
  sanitizeReturnTo,
} from "@/features/authentication/utils/safe-redirect";
import type { UserRole } from "@/types/domain";

const REDIRECT_PENDING_KEY = "antlers_google_redirect_pending";

export interface SessionUserView {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  role: UserRole;
  isAdmin: boolean;
}

interface AuthContextValue {
  user: SessionUserView | null;
  isAuthenticated: boolean;
  isAuthenticating: boolean;
  isSigningOut: boolean;
  authError: string | null;
  triggerGoogleSignIn: (returnTo?: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  initialUser,
  children,
}: {
  initialUser: SessionUserView | null;
  children: ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUserView | null>(initialUser);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Sync when server layout re-renders with updated session
  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  // Complete any pending Google redirect sign-in ONLY when a redirect was initiated
  // (avoids loading Firebase Auth SDK & Google third-party iframes for anonymous visitors)
  useEffect(() => {
    let isPending = false;
    try {
      isPending = window.sessionStorage.getItem(REDIRECT_PENDING_KEY) === "1";
    } catch {
      isPending = false;
    }
    if (!isPending) return;

    let active = true;
    import("@/features/authentication/services/google-auth.client")
      .then(({ completeGoogleRedirectSignIn }) => completeGoogleRedirectSignIn())
      .then((result) => {
        try {
          window.sessionStorage.removeItem(REDIRECT_PENDING_KEY);
        } catch {
          // ignore
        }
        if (!active) return;
        if (result.success) {
          const destination = consumePendingReturnTo() ?? "/dashboard";
          router.push(destination);
          router.refresh();
        } else if (result.error) {
          setAuthError(result.error);
        }
      });
    return () => {
      active = false;
    };
  }, [router]);

  const triggerGoogleSignIn = useCallback(
    async (returnTo?: string): Promise<boolean> => {
      const safeDestination = sanitizeReturnTo(returnTo, "/dashboard");
      setAuthError(null);
      setIsAuthenticating(true);
      persistPendingReturnTo(safeDestination);

      const { signInWithGoogle } = await import(
        "@/features/authentication/services/google-auth.client"
      );
      const result = await signInWithGoogle();
      if (result.redirected) {
        return true;
      }

      if (result.success) {
        consumePendingReturnTo();
        router.push(safeDestination);
        router.refresh();
        setIsAuthenticating(false);
        return true;
      }

      setAuthError(result.error ?? "Unable to sign in with Google.");
      setIsAuthenticating(false);
      return false;
    },
    [router]
  );

  const signOut = useCallback(async () => {
    setIsSigningOut(true);
    try {
      const { signOutFromAntlers } = await import(
        "@/features/authentication/services/google-auth.client"
      );
      await signOutFromAntlers();
      setUser(null);
      router.push("/");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  }, [router]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAuthenticating,
      isSigningOut,
      authError,
      triggerGoogleSignIn,
      signOut,
      clearAuthError,
    }),
    [
      user,
      isAuthenticating,
      isSigningOut,
      authError,
      triggerGoogleSignIn,
      signOut,
      clearAuthError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return ctx;
}
