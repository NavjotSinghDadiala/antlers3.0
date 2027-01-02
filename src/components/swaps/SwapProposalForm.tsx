"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { ItemThumbnail } from "@/components/ui/ItemImagePreview";

interface EligibleItemOption {
  id: string;
  name: string;
  imageUrl?: string;
}

export function SwapProposalForm({
  targetItemId,
  eligibleUserItems,
}: {
  targetItemId: string;
  eligibleUserItems: EligibleItemOption[];
}) {
  const router = useRouter();
  const [offeredItemId, setOfferedItemId] = useState(
    eligibleUserItems[0]?.id ?? ""
  );
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (eligibleUserItems.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#dfd8cc] bg-[#faf8f4] p-4 text-xs text-[#5d615c]">
        To propose an item-to-item swap, you need at least one approved,
        available listing of your own.{" "}
        <Link
          href="/items/new"
          className="font-semibold text-[#2f523e] underline"
        >
          List an item first
        </Link>
        .
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/swaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetItemId,
          offeredItemId,
          message: message.trim() || undefined,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        message?: string;
        data?: { id: string };
      };
      if (!res.ok || !body.data?.id) {
        throw new Error(body.message || "Could not send swap proposal.");
      }
      router.push(`/swaps/${body.data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Proposal failed.");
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
          Select Your Item to Offer *
        </label>
        <div className="mt-1.5 flex items-center gap-3">
          {(() => {
            const selected = eligibleUserItems.find(
              (item) => item.id === offeredItemId
            );
            return selected ? (
              <ItemThumbnail
                src={selected.imageUrl}
                alt={selected.name}
                size="sm"
              />
            ) : null;
          })()}
          <select
            value={offeredItemId}
            onChange={(e) => setOfferedItemId(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm focus:border-[#2f523e] focus:outline-none"
          >
            {eligibleUserItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#1a1d1a]">
          Proposal Note (optional)
        </label>
        <textarea
          rows={2}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Add a short note about your proposed exchange..."
          className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2 text-sm focus:border-[#2f523e] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting || !offeredItemId}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#b57734] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#996328] disabled:opacity-60"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <RefreshCw className="h-4 w-4" />
        )}
        <span>{submitting ? "Sending Proposal..." : "Propose Item Swap"}</span>
      </button>
    </form>
  );
}
