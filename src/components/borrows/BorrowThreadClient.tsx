"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  Wifi,
} from "lucide-react";
import { HoldToConfirmButton } from "@/components/ui/HoldToConfirmButton";
import { ItemThumbnail } from "@/components/ui/ItemImagePreview";
import {
  useRealtimeMessages,
  type RealtimeMessage,
} from "@/lib/chat/useRealtimeMessages";

type ChatMessage = RealtimeMessage;

interface BorrowDetail {
  id: string;
  itemId: string;
  itemName: string;
  itemImageUrl?: string;
  status: string;
  message: string;
  borrowerId: string;
  borrowerName: string;
  lenderId: string;
  lenderName: string;
  lenderConfirmedDelivery: boolean;
  lenderConfirmedDeliveryAt?: string;
  borrowerConfirmedDelivery: boolean;
  borrowerConfirmedDeliveryAt?: string;
  lenderConfirmedReturn: boolean;
  lenderConfirmedReturnAt?: string;
  borrowerConfirmedReturn: boolean;
  borrowerConfirmedReturnAt?: string;
  pickupLocation?: string;
  durationDays?: number;
}

const STAMP_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

function formatStamp(iso?: string): string {
  if (!iso) return "";
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return STAMP_FORMATTER.format(date);
  } catch {
    return "";
  }
}

interface BorrowThreadClientProps {
  borrow: BorrowDetail;
  currentUid: string;
  initialMessages: ChatMessage[];
}

export function BorrowThreadClient({
  borrow,
  currentUid,
  initialMessages,
}: BorrowThreadClientProps) {
  const router = useRouter();
  const isLender = borrow.lenderId === currentUid;
  const isBorrower = borrow.borrowerId === currentUid;

  const { messages, connectionState, appendLocalMessage } = useRealtimeMessages(
    "borrows",
    borrow.id,
    initialMessages
  );
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  // Smart auto-scroll: only scroll to bottom if user is already near the bottom
  useEffect(() => {
    const el = scrollBoxRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 140) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const runAction = async (
    action:
      | "ACCEPT"
      | "REJECT"
      | "CANCEL"
      | "CONFIRM_HANDOVER"
      | "REQUEST_RETURN"
      | "CONFIRM_RETURN"
  ) => {
    setFeedback(null);
    setBusyAction(action);
    try {
      const res = await fetch(
        `/api/borrows/${encodeURIComponent(borrow.id)}/action`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }
      );
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        throw new Error(body.message || "Action failed.");
      }
      setFeedback({ tone: "ok", text: body.message || "Status updated." });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not update status.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/borrows/${encodeURIComponent(borrow.id)}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: draft }),
        }
      );
      const body = (await res.json().catch(() => ({}))) as {
        message?: string;
        data?: ChatMessage;
      };
      if (!res.ok || !body.data) {
        throw new Error(body.message || "Could not send message.");
      }
      appendLocalMessage(body.data);
      setDraft("");
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Message failed.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="antlers-workspace min-h-dvh text-[#29332D] dark:text-[#faf6f1]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5d615c] hover:text-[#1a1d1a]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Dashboard</span>
        </Link>

        {feedback ? (
          <div
            role="status"
            className={`mt-4 rounded-xl border px-4 py-3 text-sm font-medium ${
              feedback.tone === "ok"
                ? "border-[#c4d9cb] bg-[#e7f0ea] text-[#264734]"
                : "border-[#efc9bd] bg-[#fbeee9] text-[#9b3d2a]"
            }`}
          >
            {feedback.text}
          </div>
        ) : null}

        <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Transaction Lifecycle & Actions */}
          <section className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs">
              <span className="inline-flex rounded-full border border-[#c4d9cb] bg-[#e7f0ea] px-3 py-1 text-xs font-semibold text-[#264734]">
                {borrow.status.replace(/_/g, " ")}
              </span>

              <div className="mt-3.5 flex items-start gap-3.5">
                <ItemThumbnail
                  src={borrow.itemImageUrl}
                  alt={borrow.itemName}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <h1 className="break-words font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#1a1d1a]">
                    {borrow.itemId ? (
                      <Link
                        href={`/items/${borrow.itemId}`}
                        className="text-[#1a1d1a] no-underline hover:text-[#b57734]"
                      >
                        {borrow.itemName}
                      </Link>
                    ) : (
                      borrow.itemName
                    )}
                  </h1>
                  <p className="mt-1 text-xs text-[#5d615c]">
                    Owner: <strong>{borrow.lenderName}</strong> · Borrower:{" "}
                    <strong>{borrow.borrowerName}</strong>
                  </p>
                </div>
              </div>

              <p className="mt-4 rounded-xl border border-[#efeae1] bg-[#faf8f4] p-3.5 text-sm text-[#4a4e49]">
                &ldquo;{borrow.message}&rdquo;
              </p>

              {/* Two-sided Confirmation Status */}
              <div className="mt-5 space-y-2 border-t border-[#efeae1] pt-4 text-xs">
                <p className="font-semibold uppercase tracking-wider text-[#5d615c]">
                  Handover Confirmations
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span>Owner Handover Confirmed</span>
                  <span className="text-right font-semibold text-[#2f523e]">
                    {borrow.lenderConfirmedDelivery
                      ? `Confirmed${borrow.lenderConfirmedDeliveryAt ? ` · ${formatStamp(borrow.lenderConfirmedDeliveryAt)}` : ""}`
                      : "Pending"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Borrower Receipt Confirmed</span>
                  <span className="text-right font-semibold text-[#2f523e]">
                    {borrow.borrowerConfirmedDelivery
                      ? `Confirmed${borrow.borrowerConfirmedDeliveryAt ? ` · ${formatStamp(borrow.borrowerConfirmedDeliveryAt)}` : ""}`
                      : "Pending"}
                  </span>
                </div>

                {borrow.status === "RETURN_REQUESTED" ||
                borrow.status === "RETURN_INITIATED" ||
                borrow.status === "RETURNED" ? (
                  <>
                    <p className="pt-2 font-semibold uppercase tracking-wider text-[#5d615c]">
                      Return Confirmations
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span>Borrower Return Confirmed</span>
                      <span className="text-right font-semibold text-[#2f523e]">
                        {borrow.borrowerConfirmedReturn
                          ? `Confirmed${borrow.borrowerConfirmedReturnAt ? ` · ${formatStamp(borrow.borrowerConfirmedReturnAt)}` : ""}`
                          : "Pending"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span>Owner Return Confirmed</span>
                      <span className="text-right font-semibold text-[#2f523e]">
                        {borrow.lenderConfirmedReturn
                          ? `Confirmed${borrow.lenderConfirmedReturnAt ? ` · ${formatStamp(borrow.lenderConfirmedReturnAt)}` : ""}`
                          : "Pending"}
                      </span>
                    </div>
                  </>
                ) : null}
              </div>

              {/* Role-Authorized Actions */}
              <div className="mt-6 flex flex-wrap gap-2.5">
                {borrow.status === "PENDING" && isLender ? (
                  <>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void runAction("ACCEPT")}
                      className="cursor-pointer rounded-full bg-[#2f523e] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#243f30] disabled:opacity-50"
                    >
                      {busyAction === "ACCEPT" ? "Accepting..." : "Accept Request"}
                    </button>
                    <HoldToConfirmButton
                      size="sm"
                      variant="danger"
                      durationMs={1300}
                      label="Hold to Decline"
                      holdingLabel="Declining..."
                      loadingLabel="Declining..."
                      disabled={busyAction !== null}
                      isLoading={busyAction === "REJECT"}
                      onConfirm={() => runAction("REJECT")}
                    />
                  </>
                ) : null}

                {(borrow.status === "PENDING" || borrow.status === "APPROVED") &&
                isBorrower ? (
                  borrow.status === "APPROVED" ? (
                    <HoldToConfirmButton
                      size="sm"
                      variant="danger"
                      durationMs={1400}
                      label="Hold to Cancel Borrowing"
                      holdingLabel="Cancelling..."
                      loadingLabel="Cancelling..."
                      disabled={busyAction !== null}
                      isLoading={busyAction === "CANCEL"}
                      onConfirm={() => runAction("CANCEL")}
                    />
                  ) : (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void runAction("CANCEL")}
                      className="min-h-[44px] cursor-pointer rounded-full border border-[#dfd8cc] px-4 py-2.5 text-xs font-semibold text-[#5d615c] hover:bg-[#f7f4ef] disabled:opacity-50 sm:min-h-[38px]"
                    >
                      Cancel Request
                    </button>
                  )
                ) : null}

                {borrow.status === "APPROVED" &&
                ((isLender && !borrow.lenderConfirmedDelivery) ||
                  (isBorrower && !borrow.borrowerConfirmedDelivery)) ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void runAction("CONFIRM_HANDOVER")}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2f523e] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#243f30] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Confirm Physical Handover</span>
                  </button>
                ) : null}

                {borrow.status === "ACTIVE" && isBorrower ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void runAction("REQUEST_RETURN")}
                    className="cursor-pointer rounded-full bg-[#b57734] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#996328] disabled:opacity-50"
                  >
                    Initiate Return
                  </button>
                ) : null}

                {(borrow.status === "RETURN_REQUESTED" ||
                  borrow.status === "RETURN_INITIATED") &&
                ((isLender && !borrow.lenderConfirmedReturn) ||
                  (isBorrower && !borrow.borrowerConfirmedReturn)) ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void runAction("CONFIRM_RETURN")}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2f523e] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#243f30] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Confirm Return Complete</span>
                  </button>
                ) : null}
              </div>
            </div>
          </section>

          {/* Right: Private Participant-Only Conversation */}
          <section className="flex flex-col rounded-2xl border border-[#e5dfd4] bg-white shadow-xs lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#efeae1] px-6 py-4">
              <h2 className="flex items-center gap-2 font-[family-name:var(--font-playfair)] text-xl font-bold text-[#1a1d1a]">
                <MessageSquare className="h-5 w-5 text-[#2f523e]" />
                <span>Transaction Conversation</span>
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#5d615c]">
                <Wifi
                  className={`h-3.5 w-3.5 ${
                    connectionState === "live"
                      ? "text-[#2f523e]"
                      : "text-[#b57734]"
                  }`}
                />
                <span>
                  {connectionState === "live" ? "Live sync" : "Private thread"}
                </span>
              </span>
            </div>

            <div
              ref={scrollBoxRef}
              className="h-[48dvh] min-h-[260px] max-h-[480px] flex-1 space-y-3 overflow-y-auto p-4 sm:p-6"
            >
              {messages.length > 0 ? (
                messages.map((m) => {
                  const mine = m.senderId === currentUid;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                    >
                      <span className="mb-1 text-[11px] font-medium text-[#8a867e]">
                        {mine ? "You" : m.senderName}
                      </span>
                      <div
                        className={`max-w-[86%] break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[82%] ${
                          mine
                            ? "bg-[#2f523e] text-white"
                            : "border border-[#e5dfd4] bg-[#faf8f4] text-[#1a1d1a]"
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex h-full items-center justify-center py-12 text-center text-sm text-[#8a867e]">
                  No messages yet. Coordinate pickup time and meeting location
                  here.
                </div>
              )}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex items-center gap-2 border-t border-[#efeae1] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4"
            >
              <input
                id="borrow-thread-message"
                name="message"
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={1000}
                placeholder="Write a message..."
                aria-label="Write a message"
                className="min-h-[44px] min-w-0 flex-1 rounded-full border border-[#dfd8cc] bg-[#faf8f4] px-4 py-2.5 text-base focus:border-[#2f523e] focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#1a1d1a] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2f523e] disabled:opacity-50 sm:px-5"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>Send</span>
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
