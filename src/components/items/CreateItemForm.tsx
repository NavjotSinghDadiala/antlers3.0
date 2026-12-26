"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MapPin,
  Trash2,
  Upload,
} from "lucide-react";

interface UploadedPhoto {
  secureUrl: string;
  publicId: string;
}

const CATEGORIES = [
  { key: "tools", label: "Tools" },
  { key: "electronics", label: "Electronics" },
  { key: "books", label: "Books" },
  { key: "sports_equipment", label: "Sports Equipment" },
  { key: "musical_instruments", label: "Musical Instruments" },
  { key: "event_props", label: "Event Props" },
  { key: "outdoor_gear", label: "Outdoor Gear" },
  { key: "home_essentials", label: "Home Essentials" },
  { key: "others", label: "Others" },
] as const;

export function CreateItemForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("tools");
  const [listingType, setListingType] = useState<"LEND" | "DONATE">("LEND");
  const [location, setLocation] = useState("");
  const [condition, setCondition] = useState("");
  const [maxDurationDays, setMaxDurationDays] = useState("7");
  const [images, setImages] = useState<UploadedPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remaining = 4 - images.length;
    if (remaining <= 0) {
      setError("You can upload up to 4 photographs per listing.");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const toUpload = files.slice(0, remaining);
      for (const file of toUpload) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`"${file.name}" exceeds the 5 MB image limit.`);
        }
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/uploads/item-image", {
          method: "POST",
          body: fd,
        });
        const body = (await res.json().catch(() => ({}))) as {
          message?: string;
          data?: UploadedPhoto;
        };
        if (!res.ok || !body.data) {
          throw new Error(body.message || "Image upload failed.");
        }
        setImages((prev) => [...prev, body.data!]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      setError("Please upload at least one photograph before submitting.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          category,
          listingType,
          location,
          condition: condition.trim() || undefined,
          maxDurationDays:
            listingType === "LEND" && maxDurationDays
              ? Number(maxDurationDays)
              : undefined,
          images,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        throw new Error(body.message || "Could not submit listing.");
      }
      router.push("/dashboard?intent=lend");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
      setSubmitting(false);
    }
  };

  return (
    <div className="antlers-workspace min-h-dvh text-[#29332D] dark:text-[#faf6f1]">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-10">
        <Link
          href="/dashboard?intent=lend"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5d615c] hover:text-[#1a1d1a]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#2f523e]">
            Share with Community
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#1a1d1a] sm:text-4xl">
            List an Item
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#5d615c]">
            New listings are reviewed by Antlers administrators before appearing
            publicly on Discover.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Form Column */}
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs sm:p-8 lg:col-span-7"
          >
            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-[#efc9bd] bg-[#fbeee9] px-4 py-3 text-sm text-[#9b3d2a]"
              >
                {error}
              </div>
            ) : null}

            {/* Photo Uploader */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5d615c]">
                Photographs ({images.length}/4 · Max 5 MB each)
              </label>

              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {images.map((img, idx) => (
                  <div
                    key={img.publicId}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-[#e5dfd4] bg-[#f7f4ef]"
                  >
                    <img
                      src={img.secureUrl}
                      alt={`Upload ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove photo ${idx + 1}`}
                      onClick={() =>
                        setImages((prev) =>
                          prev.filter((p) => p.publicId !== img.publicId)
                        )
                      }
                      className="absolute right-1.5 top-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#1a1d1a]/80 text-white opacity-90 hover:bg-[#9b3d2a]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}

                {images.length < 4 ? (
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#d8d0c2] bg-[#faf8f4] text-center text-xs font-semibold text-[#5d615c] transition-colors hover:border-[#2f523e] hover:bg-[#e7f0ea]/50">
                    {uploading ? (
                      <Loader2 className="h-5 w-5 animate-spin text-[#2f523e]" />
                    ) : (
                      <Upload className="h-5 w-5 text-[#2f523e]" />
                    )}
                    <span>{uploading ? "Uploading..." : "Add Photo"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      multiple
                      disabled={uploading}
                      onChange={(e) => void handleFileChange(e)}
                      className="sr-only"
                    />
                  </label>
                ) : null}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1a1d1a]">
                Item Name *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Acoustic Guitar with Capo & Case"
                className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm focus:border-[#2f523e] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1a1d1a]">
                Description *
              </label>
              <textarea
                required
                minLength={10}
                maxLength={1200}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share condition details, accessories included, and any pickup preferences..."
                className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm focus:border-[#2f523e] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#1a1d1a]">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm focus:border-[#2f523e] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1a1d1a]">
                  Listing Type *
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(["LEND", "DONATE"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setListingType(t)}
                      className={`cursor-pointer rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                        listingType === t
                          ? "border-[#2f523e] bg-[#2f523e] text-white"
                          : "border-[#dfd8cc] bg-[#faf8f4] text-[#5d615c] hover:text-[#1a1d1a]"
                      }`}
                    >
                      {t === "LEND" ? "Lend (Returnable)" : "Donate (Free)"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#1a1d1a]">
                  Pickup Area / Location *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Andheri West, Mumbai"
                  className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm focus:border-[#2f523e] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1a1d1a]">
                  Condition (optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  placeholder="e.g. Like new / Gently used"
                  className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm focus:border-[#2f523e] focus:outline-none"
                />
              </div>
            </div>

            {listingType === "LEND" ? (
              <div>
                <label className="block text-xs font-semibold text-[#1a1d1a]">
                  Suggested Max Lending Duration (days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={maxDurationDays}
                  onChange={(e) => setMaxDurationDays(e.target.value)}
                  className="mt-1.5 w-36 rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2 text-sm focus:border-[#2f523e] focus:outline-none"
                />
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || uploading || images.length === 0}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2f523e] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#243f30] disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>
                {submitting
                  ? "Submitting for Moderation..."
                  : "Submit Listing for Moderation"}
              </span>
            </button>
          </form>

          {/* Live Editorial Preview Column */}
          <aside className="lg:col-span-5">
            <div className="sticky top-8 rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5d615c]">
                Live Preview
              </p>
              <div className="mt-4 overflow-hidden rounded-xl border border-[#efeae1] bg-[#f7f4ef]">
                <div className="aspect-[4/3] w-full bg-[#ece6dc]">
                  {images[0] ? (
                    <img
                      src={images[0].secureUrl}
                      alt={name || "Preview"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[#8a867e]">
                      Upload a photo to preview
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-2 text-[11px] font-semibold">
                    <span className="rounded-full bg-[#e7f0ea] px-2.5 py-0.5 text-[#264734]">
                      {listingType}
                    </span>
                    <span className="capitalize text-[#5d615c]">
                      {category.replace(/_/g, " ")}
                    </span>
                  </div>
                  <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-xl font-bold text-[#1a1d1a]">
                    {name || "Your Item Title"}
                  </h2>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#5d615c]">
                    {description ||
                      "Your item description will appear here for community members."}
                  </p>
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#5d615c]">
                    <MapPin className="h-3.5 w-3.5 text-[#b57734]" />
                    <span>{location || "Pickup location"}</span>
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
