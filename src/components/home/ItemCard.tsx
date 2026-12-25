"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  HandHelping,
  ImageIcon,
  Info,
  MapPin,
  Tag,
  X,
  ZoomIn,
} from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { ANTLERS_FAST_TRANSITION } from "@/lib/motion/presets";
import type { Item } from "@/types/item";

interface ItemCardProps {
  item: Item;
}

export function ItemCard({ item }: ItemCardProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen]);

  const categoryLabel = item.category.replace(/_/g, " ");

  return (
    <motion.article
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
      transition={ANTLERS_FAST_TRANSITION}
      data-category={item.category.toLowerCase()}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#4a2e1f]/18 bg-[#f5efe9] text-[#2c1d15] shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
    >
      {/* Image area with fixed aspect ratio (prevents CLS) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#e9dfd6]">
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
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            </button>

            <div className="pointer-events-none absolute right-2.5 top-2.5 flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#16110e]/85 px-2.5 py-1 text-[11px] font-semibold capitalize text-[#ecc086] shadow-sm backdrop-blur-xs">
                <Tag className="h-3 w-3" aria-hidden="true" />
                <span>{categoryLabel}</span>
              </span>
            </div>

            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#120f0d]/80 via-[#120f0d]/35 to-transparent p-3">
              <div className="flex items-center gap-1.5">
                <span className="rounded-md bg-[#faf6f1]/95 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#4a2e1f]">
                  {item.type}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    item.isAvailable
                      ? "bg-[#233d28]/90 text-[#c9e6ce]"
                      : "bg-[#3d2518]/90 text-[#ecc086]"
                  }`}
                >
                  {item.isAvailable ? (
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Clock className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{item.isAvailable ? "Available" : "In Use"}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                aria-label={`Zoom ${item.name}`}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#120f0d]/65 text-[#faf6f1] transition-colors hover:bg-[#120f0d]"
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
        <h3 className="font-[family-name:var(--font-playfair)] text-xl font-bold leading-snug text-[#2c1d15]">
          <Link
            href={`/items/${item.id}`}
            className="text-[#2c1d15] no-underline hover:text-[#a87947]"
          >
            {item.name}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 min-h-[2.75rem] flex-1 text-sm leading-relaxed text-[#5c493d]">
          {item.description || "No description provided by the owner."}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#4a2e1f]/10 pt-3.5 text-xs font-medium text-[#5c493d]">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#a87947]/15 text-[#4a2e1f]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span>{item.location}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#c96a52] text-[11px] font-bold text-[#faf6f1]">
              {(item.owner?.username ?? "U").charAt(0).toUpperCase()}
            </span>
            <span className="max-w-[120px] truncate">
              {item.owner?.username ?? "Member"}
            </span>
          </div>
        </div>

        <div className="mt-4">
          {isAuthenticated ? (
            <Link
              href={`/items/${item.id}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4a2e1f] px-4 py-2.5 text-sm font-semibold text-[#faf6f1] transition-colors hover:bg-[#3b261a]"
            >
              <HandHelping className="h-4 w-4" aria-hidden="true" />
              <span>View &amp; Request</span>
            </Link>
          ) : (
            <div className="flex items-center justify-center gap-1.5 rounded-xl border border-[#4a2e1f]/15 bg-[#e9dfd6]/85 px-3 py-2.5 text-center text-xs font-medium text-[#4a2e1f]">
              <Info
                className="h-3.5 w-3.5 shrink-0 text-[#a87947]"
                aria-hidden="true"
              />
              <Link
                href={`/items/${item.id}`}
                className="font-bold text-[#4a2e1f] underline underline-offset-2 hover:text-[#a87947]"
              >
                View details
              </Link>
              <span>or</span>
              <button
                type="button"
                disabled={isAuthenticating}
                onClick={() => void triggerGoogleSignIn(`/items/${item.id}`)}
                className="cursor-pointer border-0 bg-transparent p-0 font-bold text-[#4a2e1f] underline underline-offset-2 hover:text-[#a87947]"
              >
                Login
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Accessible Image Lightbox Modal */}
      {item.image && previewOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={item.name}
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0b0807]/85 p-4 backdrop-blur-xs"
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
    </motion.article>
  );
}
