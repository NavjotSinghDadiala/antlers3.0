"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HandHelping, Loader2, LogIn } from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";

interface BorrowRequestFormProps {
  itemId: string;
  itemName: string;
  isOwner: boolean;
  isAvailable: boolean;
  isApproved: boolean;
}

export function BorrowRequestForm({
  itemId,
  itemName,
  isOwner,
  isAvailable,
  isApproved,
}: BorrowRequestFormProps) {
  const router = useRouter();
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();
  const [message, setMessage] = useState("");
  const [durationDays, setDurationDays] = useState("5");
  const [pickupLocation, setPickupLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isApproved) {
    return (
      <div className="rounded-xl border border-[#edd3ad] bg-[#fcf3e6] p-4 text-xs font-medium text-[#8f5b20]">
        This listing is awaiting moderator approval and cannot receive requests
        yet.
      </div>
    );
  }

  if (isOwner) {
    return (
      <div className="rounded-xl border border-[#e5dfd4] bg-[#faf8f4] p-4 text-xs font-medium text-[#5d615c]">
        You own this listing. Incoming borrow requests appear in your Dashboard.
      </div>
    );
  }

  if (!isAvailable) {
    return (
      <div className="rounded-xl border border-[#e5dfd4] bg-[#faf8f4] p-4 text-xs font-medium text-[#5d615c]">
        This item is currently lent out or unavailable. Check back once it is
        returned.
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <button
        type="button"
        disabled={isAuthenticating}
        onClick={() => void triggerGoogleSignIn(`/items/${itemId}`)}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2f523e] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#243f30] disabled:opacity-60"
      >
        <LogIn className="h-4 w-4" aria-hidden="true" />
        <span>
          {isAuthenticating
            ? "Signing in..."
            : "Login with Google to Request"}
        </span>
      </button>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/borrows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId,
          message,
          durationDays: Number(durationDays) || undefined,
          pickupLocation: pickupLocation.trim() || undefined,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        message?: string;
        data?: { id: string };
      };
      if (!res.ok || !body.data?.id) {
        throw new Error(body.message || "Could not submit borrow request.");
      }
      router.push(`/borrows/${body.data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[#efc9bd] bg-[#fbeee9] px-4 py-2.5 text-xs text-[#9b3d2a]"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label className="block text-xs font-semibold text-[#1a1d1a]">
          Message to Owner *
        </label>
        <textarea
          required
          minLength={5}
          maxLength={500}
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={`Hi! I'd love to borrow "${itemName}" for a few days...`}
          className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm focus:border-[#2f523e] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#1a1d1a]">
            Days Needed
          </label>
          <input
            type="number"
            min={1}
            max={60}
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3 py-2 text-sm focus:border-[#2f523e] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1a1d1a]">
            Preferred Pickup
          </label>
          <input
            type="text"
            maxLength={160}
            value={pickupLocation}
            onChange={(e) => setPickupLocation(e.target.value)}
            placeholder="Optional spot"
            className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3 py-2 text-sm focus:border-[#2f523e] focus:outline-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2f523e] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#243f30] disabled:opacity-60"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <HandHelping className="h-4 w-4" aria-hidden="true" />
        )}
        <span>{submitting ? "Sending Request..." : "Send Borrow Request"}</span>
      </button>
    </form>
  );
}
