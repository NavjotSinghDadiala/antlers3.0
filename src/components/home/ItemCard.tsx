"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  HandHelping,
  ImageIcon,
  Info,
  MapPin,
  Tag,
  X,
  ZoomIn,
} from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import type { Item } from "@/types/item";

interface ItemCardProps {
  item: Item;
}

export function ItemCard({ item }: ItemCardProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen]);

  return (
    <article
      data-category={item.category.toLowerCase()}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#4a2e1f]/15 bg-[#f5efe9] text-[#2c1d15] shadow-md transition-transform duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      {/* Image area */}
      <div className="relative h-52 w-full overflow-hidden bg-[#e9dfd6]">
        {item.image ? (
          <>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              aria-label={`Preview ${item.name}`}
              className="block h-full w-full cursor-pointer border-0 bg-transparent p-0"
            >
              <img
                src={item.image}
                alt={item.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </button>

            <div className="pointer-events-none absolute right-2.5 top-2.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#16110e]/85 px-3 py-1 text-xs font-semibold text-[#ecc086] shadow-sm backdrop-blur-xs">
                <Tag className="h-3 w-3" aria-hidden="true" />
                <span>{item.category.replace(/_/g, " ")}</span>
              </span>
            </div>

            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#120f0d]/75 via-[#120f0d]/35 to-transparent p-3">
              <span className="rounded-md bg-[#faf6f1]/95 px-2.5 py-0.5 text-xs font-semibold capitalize text-[#4a2e1f]">
                {item.type}
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                aria-label={`Zoom ${item.name}`}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#120f0d]/60 text-[#faf6f1] transition-colors hover:bg-[#120f0d]"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#5c493d]/50">
            <ImageIcon className="h-10 w-10" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#2c1d15]">
          {item.name}
        </h3>

        <p className="mt-2 min-h-[2.75rem] flex-1 text-sm leading-relaxed text-[#5c493d]">
          {item.description || "No description available"}
        </p>

        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-[#5c493d]">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#a87947]/15 text-[#4a2e1f]">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>{item.location}</span>
        </div>

        <div className="mt-3 flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#c96a52] text-xs font-bold text-[#faf6f1]">
            {(item.owner?.username ?? "U").charAt(0).toUpperCase()}
          </span>
          <span className="text-xs font-medium text-[#5c493d]">
            {item.owner?.username ?? "Community Member"}
          </span>
        </div>

        <div className="mt-5">
          {isAuthenticated ? (
            <Link
              href="/dashboard?intent=borrow"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4a2e1f] px-4 py-2.5 text-sm font-semibold text-[#faf6f1] transition-colors hover:bg-[#3b261a]"
            >
              <HandHelping className="h-4 w-4" aria-hidden="true" />
              <span>Borrow Now</span>
            </Link>
          ) : (
            <div className="flex items-center justify-center gap-1.5 rounded-xl border border-[#4a2e1f]/15 bg-[#e9dfd6]/80 px-3 py-2.5 text-center text-xs font-medium text-[#4a2e1f]">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#a87947]" aria-hidden="true" />
              <button
                type="button"
                disabled={isAuthenticating}
                onClick={() =>
                  void triggerGoogleSignIn("/dashboard?intent=borrow")
                }
                className="cursor-pointer border-0 bg-transparent p-0 font-bold text-[#4a2e1f] underline underline-offset-2 hover:text-[#a87947]"
              >
                Login
              </button>
              <span>to borrow</span>
            </div>
          )}
        </div>
      </div>

      {/* Accessible Image Zoom Modal */}
      {item.image && previewOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={item.name}
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0b0807]/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[#faf6f1]/15 bg-[#16110e] text-[#faf6f1] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#faf6f1]/10 px-5 py-3.5">
              <h4 className="font-[family-name:var(--font-playfair)] text-lg font-semibold">
                {item.name}
              </h4>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewOpen(false)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#cfc3b6] transition-colors hover:bg-[#faf6f1]/10 hover:text-[#faf6f1]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex justify-center bg-[#0e0b09] p-4">
              <img
                src={item.image}
                alt={item.name}
                className="max-h-[75vh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}
