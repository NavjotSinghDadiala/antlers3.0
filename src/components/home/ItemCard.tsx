"use client";

import { useState } from "react";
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
  ZoomIn,
} from "lucide-react";
import { ItemImageLightbox } from "@/components/ui/ItemImagePreview";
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

  const categoryLabel = item.category.replace(/_/g, " ");

  return (
    <motion.article
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
      transition={ANTLERS_FAST_TRANSITION}
      data-category={item.category.toLowerCase()}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#2B211C]/14 bg-[#FAF6F0] text-[#2B211C] shadow-[0_12px_32px_-14px_rgba(43,33,28,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C08045] hover:shadow-[0_24px_48px_-14px_rgba(43,33,28,0.24)] dark:border-[#F2E9DC]/16 dark:bg-[#231A16] dark:text-[#F2E9DC] dark:hover:border-[#C08045]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8DCCB] dark:bg-[#1B1410]">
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

            <div className="pointer-events-none absolute right-2 top-2 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#2B211C]/14 bg-[#FAF6F0]/92 px-3 py-1 font-[family-name:var(--font-montserrat)] text-[11px] font-semibold capitalize text-[#2B211C] shadow-xs backdrop-blur-xs dark:border-[#F2E9DC]/16 dark:bg-[#1B1410]/85 dark:text-[#D7A06A]">
                <Tag className="h-3 w-3 text-[#C08045]" aria-hidden="true" />
                <span>{categoryLabel}</span>
              </span>
            </div>

            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#1B1410]/85 via-[#2B211C]/35 to-transparent p-4">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#FAF6F0]/95 px-2.5 py-0.5 font-[family-name:var(--font-montserrat)] text-[11px] font-semibold capitalize text-[#2B211C]">
                  {item.type}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-[family-name:var(--font-montserrat)] text-[11px] font-semibold ${item.isAvailable
                    ? "bg-[#C08045] text-[#FAF6F0]"
                    : "bg-[#2B211C] text-[#F2E9DC]"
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
                className="antlers-btn-interactive inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#FAF6F0]/90 text-[#2B211C] hover:bg-white dark:bg-[#1B1410]/80 dark:text-[#F2E9DC]"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#7A6659]/60">
            <ImageIcon className="h-10 w-10" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-[family-name:var(--font-playfair)] text-xl font-bold leading-snug text-[#2B211C] dark:text-[#F2E9DC]">
          <Link
            href={`/items/${item.id}`}
            className="text-[#2B211C] no-underline transition-colors hover:text-[#C08045] dark:text-[#F2E9DC] dark:hover:text-[#D7A06A]"
          >
            {item.name}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 min-h-[2.75rem] flex-1 font-[family-name:var(--font-montserrat)] text-sm leading-relaxed text-[#5C4A40] dark:text-[#D4C3B0]">
          {item.description || "No description provided by the owner."}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#2B211C]/12 pt-4 font-[family-name:var(--font-montserrat)] text-xs font-medium text-[#5C4A40] dark:border-[#F2E9DC]/12 dark:text-[#D4C3B0]">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C08045]/14 text-[#C08045]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span>{item.location}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2B211C] text-[11px] font-bold text-[#F2E9DC] dark:bg-[#C08045] dark:text-[#1B1410]">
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
              className="antlers-btn-interactive inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C08045] px-4 py-2.5 font-[family-name:var(--font-montserrat)] text-sm font-semibold text-[#FAF6F0] hover:bg-[#A86B34]"
            >
              <HandHelping className="h-4 w-4" aria-hidden="true" />
              <span>View &amp; Request</span>
            </Link>
          ) : (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[#2B211C]/14 bg-[#F2E9DC] px-4 py-2.5 text-center font-[family-name:var(--font-montserrat)] text-xs font-medium text-[#2B211C] dark:border-[#F2E9DC]/14 dark:bg-[#1B1410] dark:text-[#F2E9DC]">
              <Info
                className="h-3.5 w-3.5 shrink-0 text-[#C08045]"
                aria-hidden="true"
              />
              <Link
                href={`/items/${item.id}`}
                className="font-bold text-[#C08045] underline underline-offset-2 hover:text-[#A86B34]"
              >
                View details
              </Link>
              <span>or</span>
              <button
                type="button"
                disabled={isAuthenticating}
                onClick={() => void triggerGoogleSignIn(`/items/${item.id}`)}
                className="cursor-pointer border-0 bg-transparent p-0 font-bold text-[#C08045] underline underline-offset-2 hover:text-[#A86B34]"
              >
                Login
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Reusable Accessible Image Lightbox Modal */}
      {item.image ? (
        <ItemImageLightbox
          open={previewOpen}
          src={item.image}
          alt={item.name}
          title={item.name}
          onClose={() => setPreviewOpen(false)}
        />
      ) : null}
    </motion.article>
  );
}
