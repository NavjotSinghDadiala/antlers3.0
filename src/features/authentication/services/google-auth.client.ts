"use client";

import {
  GoogleAuthProvider,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type AuthError,
} from "firebase/auth";
import {
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
} from "@/lib/firebase/client";
import type { GoogleAuthResult } from "@/features/authentication/types/auth.types";

const POPUP_FALLBACK_CODES = new Set([
  "auth/popup-blocked",
  "auth/operation-not-supported-in-this-environment",
]);

function buildGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

async function exchangeIdTokenForSession(idToken: string): Promise<void> {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ idToken }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;
    throw new Error(
      body?.message || "Could not create your Antlers session. Please try again."
    );
  }
}

function mapFirebaseError(error: unknown): string {
  const code = (error as AuthError | undefined)?.code;
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in was cancelled. Click Continue with Google whenever you're ready.";
    case "auth/network-request-failed":
      return "Network error while contacting Google. Please check your connection.";
    case "auth/user-disabled":
      return "This account has been suspended. Please contact Antlers support.";
    default:
      return error instanceof Error
        ? error.message
        : "Unable to sign in with Google right now.";
  }
}

export async function signInWithGoogle(): Promise<GoogleAuthResult> {
  if (!isFirebaseClientConfigured()) {
    return {
      success: false,
      error:
        "Firebase Google Sign-In is not configured yet. Add NEXT_PUBLIC_FIREBASE_* values in .env.",
    };
  }

  const auth = getFirebaseClientAuth();
  const provider = buildGoogleProvider();

  try {
    const credential = await signInWithPopup(auth, provider);
    const idToken = await credential.user.getIdToken(true);
    await exchangeIdTokenForSession(idToken);
    return { success: true };
  } catch (error) {
    const code = (error as AuthError | undefined)?.code;
    if (code && POPUP_FALLBACK_CODES.has(code)) {
      try {
        window.sessionStorage.setItem("antlers_google_redirect_pending", "1");
      } catch {
        // ignore storage errors
      }
      await signInWithRedirect(auth, provider);
      return { success: true, redirected: true };
    }

    return {
      success: false,
      error: mapFirebaseError(error),
    };
  }
}

export async function completeGoogleRedirectSignIn(): Promise<GoogleAuthResult> {
  if (!isFirebaseClientConfigured()) {
    return { success: false };
  }

  const auth = getFirebaseClientAuth();
  try {
    const result = await getRedirectResult(auth);
    if (!result?.user) {
      return { success: false };
    }

    const idToken = await result.user.getIdToken(true);
    await exchangeIdTokenForSession(idToken);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: mapFirebaseError(error),
    };
  }
}

export async function signOutFromAntlers(): Promise<void> {
  try {
    await fetch("/api/auth/session", {
      method: "DELETE",
      credentials: "same-origin",
    });
  } finally {
    if (isFirebaseClientConfigured()) {
      await signOut(getFirebaseClientAuth()).catch(() => undefined);
    }
  }
}
