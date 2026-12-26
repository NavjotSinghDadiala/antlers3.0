"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  HeartHandshake,
  Loader2,
  Lock,
  MapPin,
  Sparkles,
} from "lucide-react";
import { MysteryGiftBox } from "@/components/mystery-box/MysteryGiftBox";
import type { RecipientMysteryReveal } from "@/types/mystery-box";

export function MysteryRevealClient({
  reveal,
}: {
  reveal: RecipientMysteryReveal;
}) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [unboxed, setUnboxed] = useState(reveal.contributorRevealed);
  const [confirming, setConfirming] = useState(false);
  const [revealedName, setRevealedName] = useState<string | undefined>(
    reveal.contributorName
  );
  const [status, setStatus] = useState(reveal.exchangeStatus);
  const [feedback, setFeedback] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);

  const handleConfirmReceipt = async () => {
    setConfirming(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/mystery-box/rounds/${encodeURIComponent(reveal.roundId)}/confirm-receipt`,
        { method: "POST" }
      );
      const body = (await res.json().catch(() => ({}))) as {
        message?: string;
        data?: { contributorName?: string; status?: typeof status };
      };
      if (!res.ok) throw new Error(body.message || "Could not confirm receipt.");
      setStatus("COMPLETED");
      if (body.data?.contributorName) {
        setRevealedName(body.data.contributorName);
      }
      setFeedback({
        tone: "ok",
        text: body.message || "Receipt confirmed! Secret contributor unlocked.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not confirm receipt.",
      });
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#441128_0%,#14142e_50%,#090b1a_100%)] px-4 py-10 text-[#fdf8f0] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-4xl">
        <Link
          href={`/games/mystery-box/${reveal.roundId}/my-box`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5dfb0] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to My Mystery Box</span>
        </Link>

        {/* Interactive Unboxing Stage */}
        <div className="mt-6 rounded-3xl border border-[#e8c574]/30 bg-[#121229]/92 p-6 text-center shadow-2xl sm:p-10">
          <p className="font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.26em] text-[#e8c574]">
            {reveal.roundTitle} · Code {reveal.anonymousCode}
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#fdf8f0] sm:text-4xl">
            {unboxed ? "Your Mystery Item" : "Your Mystery Is Ready"}
          </h1>

          <div className="mt-4">
            <MysteryGiftBox
              size="md"
              opened={unboxed}
              interactive={!unboxed}
              onClick={() => setUnboxed(true)}
            />
          </div>

          {!unboxed ? (
            <div className="mt-4">
              <p className="mx-auto max-w-md text-sm text-[#cfc6d4]">
                Tap the gift box or click below to lift the lid and discover
                what another community member contributed for you.
              </p>
              <button
                type="button"
                onClick={() => setUnboxed(true)}
                className="mt-6 inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#e8c574] via-[#f5dfb0] to-[#d99b52] px-8 py-3 text-sm font-bold text-[#140a12] shadow-xl transition-transform hover:scale-[1.03]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Unbox My Mystery</span>
              </button>
            </div>
          ) : null}

          <AnimatePresence>
            {unboxed ? (
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: 24, scale: 0.97 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="mt-8 border-t border-[#f5dfb0]/15 pt-8 text-left"
              >
                {feedback ? (
                  <div
                    role="status"
                    className={`mb-6 rounded-xl border px-4 py-3 text-xs font-semibold ${
                      feedback.tone === "ok"
                        ? "border-[#7ea384]/40 bg-[#7ea384]/15 text-[#c9e6ce]"
                        : "border-[#c96a52]/40 bg-[#a8243b]/25 text-[#ffd5cc]"
                    }`}
                  >
                    {feedback.text}
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                  {/* Allocated Item Photography */}
                  <div className="space-y-3 md:col-span-6">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#f5dfb0]/20 bg-[#1a1836]">
                      {reveal.images[0]?.secureUrl ? (
                        <Image
                          src={reveal.images[0].secureUrl}
                          alt={reveal.itemName}
                          fill
                          priority
                          sizes="(max-width: 768px) 100vw, 45vw"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-[#9892ab]">
                          No photo provided
                        </div>
                      )}
                    </div>
                    {reveal.images.length > 1 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {reveal.images.slice(1).map((img, i) => (
                          <div
                            key={img.publicId}
                            className="relative aspect-square overflow-hidden rounded-xl border border-[#f5dfb0]/15"
                          >
                            <Image
                              src={img.secureUrl}
                              alt={`${reveal.itemName} ${i + 2}`}
                              fill
                              sizes="140px"
                              className="object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {/* Item Story, Anonymous Code & Meetup Handoff */}
                  <div className="flex flex-col justify-between md:col-span-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-[#e8c574]/40 bg-[#e8c574]/15 px-3 py-0.5 text-[11px] font-bold text-[#f5dfb0]">
                          {reveal.anonymousCode}
                        </span>
                        <span className="rounded-full border border-[#f5dfb0]/15 bg-[#1a1836] px-3 py-0.5 text-[11px] capitalize text-[#cfc6d4]">
                          {reveal.category.replace(/_/g, " ")} · {reveal.condition}
                        </span>
                      </div>

                      <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#fdf8f0]">
                        {reveal.itemName}
                      </h2>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#e6dce4]/90">
                        {reveal.description}
                      </p>

                      {/* Contributor Identity Status Card */}
                      <div className="mt-5 rounded-2xl border border-[#e8c574]/25 bg-gradient-to-br from-[#230e20] to-[#171430] p-4">
                        {status === "COMPLETED" && revealedName ? (
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e8c574] text-[#140a12]">
                              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[#e8c574]">
                                Secret Contributor Revealed
                              </p>
                              <p className="text-base font-bold text-[#fdf8f0]">
                                Gifted by {revealedName}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e8c574]/35 bg-[#090b1a]/60 text-[#f5dfb0]">
                              <Lock className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div>
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[#e8c574]">
                                Secret Contributor
                              </p>
                              <p className="text-xs text-[#cfc6d4]">
                                Anonymous until you collect this item at the
                                meetup and confirm receipt below.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Meetup Collection Info */}
                      <div className="mt-4 space-y-1.5 text-xs text-[#cfc6d4]">
                        <p className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#e8c574]" aria-hidden="true" />
                          <span>
                            <strong>Meetup:</strong> {reveal.meetupDate}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#e8c574]" aria-hidden="true" />
                          <span>
                            <strong>Venue:</strong> {reveal.meetupLocation}
                          </span>
                        </p>
                        <p>
                          <strong>Exchange Status:</strong>{" "}
                          <span className="font-semibold text-[#f5dfb0]">
                            {status.replace(/_/g, " ")}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Confirm Physical Receipt Action (Only When DISTRIBUTED) */}
                    <div className="mt-6">
                      {status === "DISTRIBUTED" ? (
                        <button
                          type="button"
                          disabled={confirming}
                          onClick={() => void handleConfirmReceipt()}
                          className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#e8c574] via-[#f5dfb0] to-[#d99b52] px-6 py-3 text-sm font-bold text-[#140a12] shadow-lg disabled:opacity-50"
                        >
                          {confirming ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          )}
                          <span>
                            {confirming
                              ? "Confirming..."
                              : "Confirm Physical Receipt & Reveal Contributor"}
                          </span>
                        </button>
                      ) : status === "COMPLETED" ? (
                        <div className="rounded-xl border border-[#7ea384]/35 bg-[#7ea384]/15 px-4 py-3 text-center text-xs font-semibold text-[#d4eed8]">
                          Exchange completed! Thank you for sharing with Antlers.
                        </div>
                      ) : (
                        <p className="rounded-xl border border-[#f5dfb0]/12 bg-[#1a1836] px-4 py-3 text-xs text-[#cfc6d4]">
                          Present code <strong>{reveal.anonymousCode}</strong> to
                          an Antlers host at the meetup desk. Once handed over,
                          you can confirm receipt here to reveal your secret
                          contributor.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
