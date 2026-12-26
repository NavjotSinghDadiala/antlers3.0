"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Gift,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import type {
  MysteryBoxContribution,
  MysteryBoxContributionImage,
} from "@/types/mystery-box";

const CATEGORIES = [
  { value: "books", label: "Books" },
  { value: "electronics", label: "Electronics" },
  { value: "home_essentials", label: "Home Essentials" },
  { value: "outdoor_gear", label: "Outdoor Gear" },
  { value: "sports_equipment", label: "Sports Equipment" },
  { value: "musical_instruments", label: "Musical Instruments" },
  { value: "tools", label: "Tools" },
  { value: "event_props", label: "Event Props" },
  { value: "others", label: "Others" },
] as const;

export function ContributionFormClient({
  roundId,
  roundTitle,
  existingContribution,
}: {
  roundId: string;
  roundTitle: string;
  existingContribution: MysteryBoxContribution | null;
}) {
  const router = useRouter();
  const isLocked =
    existingContribution?.status === "APPROVED" ||
    existingContribution?.status === "PENDING";

  const [itemName, setItemName] = useState(existingContribution?.itemName ?? "");
  const [description, setDescription] = useState(
    existingContribution?.description ?? ""
  );
  const [category, setCategory] = useState<string>(
    existingContribution?.category ?? "books"
  );
  const [condition, setCondition] = useState(
    existingContribution?.condition ?? "Gently Used"
  );
  const [adminNotes, setAdminNotes] = useState(
    existingContribution?.adminNotes ?? ""
  );
  const [images, setImages] = useState<MysteryBoxContributionImage[]>(
    existingContribution?.images ?? []
  );
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remaining = 4 - images.length;
    if (remaining <= 0) {
      setFeedback({ tone: "err", text: "Maximum 4 photographs allowed." });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const uploaded: MysteryBoxContributionImage[] = [];
      for (const file of files.slice(0, remaining)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("scope", "mystery-box");
        const res = await fetch("/api/uploads/item-image", {
          method: "POST",
          body: fd,
        });
        const body = (await res.json().catch(() => ({}))) as {
          message?: string;
          data?: MysteryBoxContributionImage;
        };
        if (!res.ok || !body.data) {
          throw new Error(body.message || "Photograph upload failed.");
        }
        uploaded.push(body.data);
      }
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      setFeedback({
        tone: "err",
        text: "Please upload at least one photograph of your mystery item.",
      });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/mystery-box/rounds/${encodeURIComponent(roundId)}/contribute`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            itemName,
            description,
            category,
            condition,
            images,
            adminNotes: adminNotes.trim() || undefined,
          }),
        }
      );
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(body.message || "Submission failed.");
      setFeedback({
        tone: "ok",
        text: body.message || "Contribution submitted for admin approval!",
      });
      router.push(`/games/mystery-box/${roundId}/my-box`);
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Submission failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="antlers-organic-canvas min-h-dvh px-4 py-10 dark:bg-[radial-gradient(ellipse_at_top,#350f23_0%,#12132a_48%,#090b1a_100%)] dark:text-[#fdf8f0] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-3xl">
        <Link
          href={`/games/mystery-box/${roundId}/my-box`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#244B38] hover:underline dark:text-[#f5dfb0]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to My Mystery Box</span>
        </Link>

        <div className="mt-5 rounded-3xl border border-[#DCE8D8] bg-white p-6 shadow-[0_20px_50px_-18px_rgba(36,75,56,0.14)] dark:border-[#e8c574]/25 dark:bg-[#121229]/95 dark:shadow-2xl sm:p-9">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#687C50] dark:text-[#e8c574]">
            <Gift className="h-4 w-4" aria-hidden="true" />
            <span>{roundTitle}</span>
          </div>
          <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#29332D] dark:text-[#fdf8f0]">
            {existingContribution?.status === "REJECTED"
              ? "Replace Your Mystery Contribution"
              : "Contribute One Mystery Item"}
          </h1>
          <p className="mt-2 text-sm text-[#5B665E] dark:text-[#cfc6d4]">
            Each participant contributes one approved item. Your identity stays
            secret until the recipient confirms physical receipt at the meetup.
          </p>

          {existingContribution?.status === "REJECTED" ? (
            <div className="mt-5 rounded-2xl border border-[#E5C2B8] bg-[#FCF0EC] p-4 text-xs text-[#9A402A] dark:border-[#c96a52]/40 dark:bg-[#a8243b]/20 dark:text-[#ffd5cc]">
              <strong>Previous submission was not approved:</strong>{" "}
              {existingContribution.moderationNotes ||
                "Please submit an eligible replacement item before the deadline."}
            </div>
          ) : null}

          {isLocked ? (
            <div className="mt-6 rounded-2xl border border-[#A9BCA0] bg-[#E9F1E7] p-5 text-sm text-[#244B38] dark:border-[#7ea384]/40 dark:bg-[#7ea384]/15 dark:text-[#d4eed8]">
              <p className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span>
                  Your contribution &ldquo;{existingContribution?.itemName}&rdquo;
                  is currently <strong>{existingContribution?.status}</strong>.
                </span>
              </p>
              <Link
                href={`/games/mystery-box/${roundId}/my-box`}
                className="mt-4 inline-flex rounded-full bg-[#244B38] px-5 py-2 text-xs font-bold text-white hover:bg-[#315C43] dark:bg-[#e8c574] dark:text-[#140a12]"
              >
                Track Status in My Mystery Box
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {feedback ? (
                <div
                  role="alert"
                  className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                    feedback.tone === "ok"
                      ? "border-[#A9BCA0] bg-[#E9F1E7] text-[#244B38] dark:border-[#7ea384]/40 dark:bg-[#7ea384]/15 dark:text-[#c9e6ce]"
                      : "border-[#E5C2B8] bg-[#FCF0EC] text-[#9A402A] dark:border-[#c96a52]/40 dark:bg-[#a8243b]/25 dark:text-[#ffd5cc]"
                  }`}
                >
                  {feedback.text}
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-semibold text-[#29332D] dark:text-[#f5dfb0]">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={100}
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Hardcover Art Book or Ceramic Pour-Over Set"
                  className="mt-1.5 w-full rounded-xl border border-[#E8E8DF] bg-[#F8F8F2] px-4 py-3 text-sm text-[#29332D] placeholder:text-[#737D74] focus:border-[#244B38] focus:bg-white focus:outline-none dark:border-[#f5dfb0]/20 dark:bg-[#1a1836] dark:text-[#fdf8f0] dark:placeholder:text-[#9892ab] dark:focus:border-[#e8c574]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#29332D] dark:text-[#f5dfb0]">
                  Story &amp; Description
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the item, its condition, and why someone will enjoy receiving it..."
                  className="mt-1.5 w-full rounded-xl border border-[#E8E8DF] bg-[#F8F8F2] px-4 py-3 text-sm text-[#29332D] placeholder:text-[#737D74] focus:border-[#244B38] focus:bg-white focus:outline-none dark:border-[#f5dfb0]/20 dark:bg-[#1a1836] dark:text-[#fdf8f0] dark:placeholder:text-[#9892ab] dark:focus:border-[#e8c574]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#29332D] dark:text-[#f5dfb0]">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E8E8DF] bg-[#F8F8F2] px-4 py-3 text-sm text-[#29332D] focus:border-[#244B38] focus:bg-white focus:outline-none dark:border-[#f5dfb0]/20 dark:bg-[#1a1836] dark:text-[#fdf8f0] dark:focus:border-[#e8c574]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#29332D] dark:text-[#f5dfb0]">
                    Condition
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    placeholder="Like New / Gently Used"
                    className="mt-1.5 w-full rounded-xl border border-[#E8E8DF] bg-[#F8F8F2] px-4 py-3 text-sm text-[#29332D] focus:border-[#244B38] focus:bg-white focus:outline-none dark:border-[#f5dfb0]/20 dark:bg-[#1a1836] dark:text-[#fdf8f0] dark:focus:border-[#e8c574]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#29332D] dark:text-[#f5dfb0]">
                  Photographs ({images.length}/4 · JPEG, PNG, WebP, AVIF up to 5 MB)
                </label>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {images.map((img) => (
                    <div
                      key={img.publicId}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-[#E8E8DF] bg-[#F8F8F2] dark:border-[#f5dfb0]/20 dark:bg-[#1a1836]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.secureUrl}
                        alt="Uploaded mystery item"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label="Remove photograph"
                        onClick={() =>
                          setImages((prev) =>
                            prev.filter((p) => p.publicId !== img.publicId)
                          )
                        }
                        className="absolute right-1.5 top-1.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#9A402A] shadow-xs hover:bg-[#9A402A] hover:text-white dark:bg-[#090b1a]/80 dark:text-[#ffd5cc] dark:hover:bg-[#a8243b]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  {images.length < 4 ? (
                    <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#A9BCA0] bg-[#F8F8F2] text-xs font-semibold text-[#244B38] hover:bg-[#E9F1E7] dark:border-[#e8c574]/45 dark:bg-[#1a1836]/70 dark:text-[#f5dfb0] dark:hover:bg-[#23193b]">
                      {uploading ? (
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                      ) : (
                        <ImagePlus className="h-5 w-5" aria-hidden="true" />
                      )}
                      <span>{uploading ? "Uploading..." : "Add Photo"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        multiple
                        disabled={uploading}
                        onChange={(e) => void handleUploadFiles(e)}
                        className="sr-only"
                      />
                    </label>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#29332D] dark:text-[#f5dfb0]">
                  Private Notes for Admin (optional — never shown to recipient)
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Any handling or packaging notes for the Antlers host"
                  className="mt-1.5 w-full rounded-xl border border-[#E8E8DF] bg-[#F8F8F2] px-4 py-3 text-sm text-[#29332D] placeholder:text-[#737D74] focus:border-[#244B38] focus:bg-white focus:outline-none dark:border-[#f5dfb0]/20 dark:bg-[#1a1836] dark:text-[#fdf8f0] dark:placeholder:text-[#9892ab] dark:focus:border-[#e8c574]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || uploading}
                className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#244B38] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#315C43] disabled:opacity-50 dark:bg-gradient-to-r dark:from-[#e8c574] dark:via-[#f5dfb0] dark:to-[#d99b52] dark:text-[#140a12] dark:shadow-lg"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Gift className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? "Submitting Contribution..."
                    : "Submit Mystery Contribution for Approval"}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
