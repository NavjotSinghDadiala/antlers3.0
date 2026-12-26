"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";

interface UploadedPhoto {
  secureUrl: string;
  publicId: string;
}

interface EditItemFormProps {
  item: {
    id: string;
    name: string;
    description: string;
    category: string;
    location: string;
    condition: string;
    maxDurationDays?: number;
    status: string;
    isAvailable: boolean;
    images: UploadedPhoto[];
  };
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

export function EditItemForm({ item }: EditItemFormProps) {
  const router = useRouter();
  const [name, setName] = useState(item.name);
  const [description, setDescription] = useState(item.description);
  const [category, setCategory] = useState(item.category);
  const [location, setLocation] = useState(item.location);
  const [condition, setCondition] = useState(item.condition);
  const [isAvailable, setIsAvailable] = useState(item.isAvailable);
  const [images, setImages] = useState<UploadedPhoto[]>(item.images);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const remaining = 4 - images.length;
    if (remaining <= 0) {
      setError("Up to 4 photographs are supported.");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      for (const file of files.slice(0, remaining)) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`"${file.name}" exceeds the 5 MB limit.`);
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
          throw new Error(body.message || "Upload failed.");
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      setError("At least one photograph is required.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/items/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          category,
          location,
          condition: condition.trim() || undefined,
          isAvailable,
          images,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(body.message || "Failed to save changes.");
      router.push("/dashboard?intent=lend");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete "${item.name}" and its photos?`)) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/items/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(body.message || "Could not delete listing.");
      router.push("/dashboard?intent=lend");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
      setDeleting(false);
    }
  };

  return (
    <div className="antlers-workspace min-h-dvh text-[#29332D] dark:text-[#faf6f1]">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-10">
        <Link
          href="/dashboard?intent=lend"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5d615c] hover:text-[#1a1d1a]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Dashboard</span>
        </Link>

        <h1 className="mt-4 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#1a1d1a]">
          Edit Listing
        </h1>

        {item.status === "APPROVED" ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#edd3ad] bg-[#fcf3e6] p-4 text-xs text-[#8f5b20]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Changing the title, description, category, or photographs of an
              approved listing will return it to <strong>PENDING</strong>{" "}
              moderation for re-approval.
            </span>
          </div>
        ) : null}

        <form
          onSubmit={handleSave}
          className="mt-6 space-y-5 rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs sm:p-8"
        >
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-[#efc9bd] bg-[#fbeee9] px-4 py-3 text-sm text-[#9b3d2a]"
            >
              {error}
            </div>
          ) : null}

          {/* Photos */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5d615c]">
              Photographs ({images.length}/4)
            </label>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {images.map((img, idx) => (
                <div
                  key={img.publicId}
                  className="relative aspect-square overflow-hidden rounded-xl border border-[#e5dfd4]"
                >
                  <img
                    src={img.secureUrl}
                    alt={`Photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() =>
                      setImages((prev) =>
                        prev.filter((p) => p.publicId !== img.publicId)
                      )
                    }
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#1a1d1a]/80 text-white hover:bg-[#9b3d2a]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {images.length < 4 ? (
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#d8d0c2] bg-[#faf8f4] text-xs font-semibold text-[#5d615c] hover:border-[#2f523e]">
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
                    onChange={(e) => void handleFileUpload(e)}
                    className="sr-only"
                  />
                </label>
              ) : null}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold">Item Name *</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm focus:border-[#2f523e] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold">Description *</label>
            <textarea
              required
              minLength={10}
              maxLength={1200}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm focus:border-[#2f523e] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold">Location *</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#efeae1] pt-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1a1d1a]">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="h-4 w-4 accent-[#2f523e]"
              />
              <span>Available for community requests</span>
            </label>

            <input
              type="text"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              placeholder="Condition (optional)"
              className="rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3 py-1.5 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleDelete()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#efc9bd] bg-[#fbeee9] px-4 py-2.5 text-xs font-semibold text-[#9b3d2a] hover:bg-[#f6dfd6] disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{deleting ? "Deleting..." : "Delete Listing"}</span>
            </button>

            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#2f523e] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#243f30] disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
