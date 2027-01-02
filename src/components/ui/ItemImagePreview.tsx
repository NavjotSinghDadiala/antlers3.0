"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ImageIcon, X, ZoomIn } from "lucide-react";
import {
  focusInitialLightboxTarget,
  handleLightboxKeyDown,
  restoreFocusSafely,
} from "@/components/ui/lightbox-focus";

export interface ItemImageLightboxProps {
  open: boolean;
  src: string;
  alt: string;
  title?: string;
  onClose: () => void;
}

/**
 * Reusable accessible full-screen image preview lightbox.
 * Uses a portal into document.body so parent overflow/transform contexts never clip it.
 */
export function ItemImageLightbox({
  open,
  src,
  alt,
  title,
  onClose,
}: ItemImageLightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      handleLightboxKeyDown(e, {
        dialog: dialogRef.current,
        activeElement: document.activeElement,
        onClose,
      });
    };
    window.addEventListener("keydown", onKeyDown);

    // Move keyboard focus into the lightbox (close button first, dialog fallback)
    const raf = window.requestAnimationFrame(() => {
      focusInitialLightboxTarget(closeBtnRef.current, dialogRef.current);
    });

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      restoreFocusSafely(previouslyFocused);
    };
  }, [open, onClose]);

  if (!open || !mounted || !src) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ? `Image preview: ${title}` : `Image preview: ${alt}`}
      onClick={onClose}
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#15100D]/82 p-3 backdrop-blur-xs sm:p-6"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#DFD2C0] bg-[#FBF7F0] text-[#2B211C] shadow-2xl focus:outline-none dark:border-[#F2E9DC]/15 dark:bg-[#1F1713] dark:text-[#F2E9DC]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#E6D9C7] px-4 py-3 dark:border-[#F2E9DC]/12 sm:px-5">
          <h4 className="min-w-0 truncate font-[family-name:var(--font-playfair)] text-base font-bold sm:text-lg">
            {title || alt}
          </h4>
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Close image preview"
            onClick={onClose}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#5E4D41] transition-colors hover:bg-[#F2E9DC] hover:text-[#2B211C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C08045] dark:text-[#CBBBA8] dark:hover:bg-[#F2E9DC]/10 dark:hover:text-[#F2E9DC]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-[#F4ECE1] p-3 dark:bg-[#120D0A] sm:p-5">
          <img
            src={src}
            alt={alt}
            className="max-h-[76dvh] w-auto max-w-full rounded-xl object-contain shadow-sm"
          />
        </div>
      </div>
    </div>,
    document.body
  );
}

const THUMBNAIL_SIZES = {
  sm: "h-11 w-11 rounded-xl",
  md: "h-14 w-14 rounded-xl",
  lg: "h-16 w-16 sm:h-20 sm:w-20 rounded-2xl",
} as const;

export interface ItemThumbnailProps {
  src?: string | null;
  alt: string;
  title?: string;
  size?: keyof typeof THUMBNAIL_SIZES;
  className?: string;
}

/**
 * Compact clickable item thumbnail with graceful fallback and full-screen lightbox preview.
 * Always render as a sibling to navigation links (never nested inside an <a> / <Link>).
 */
export function ItemThumbnail({
  src,
  alt,
  title,
  size = "md",
  className = "",
}: ItemThumbnailProps) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const cleanSrc = typeof src === "string" ? src.trim() : "";
  const sizeClass = THUMBNAIL_SIZES[size];

  if (!cleanSrc || failed) {
    return (
      <div
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center border border-[#DFD2C0] bg-[#F2E9DC]/80 text-[#8A7565] dark:border-[#F2E9DC]/12 dark:bg-[#2B211C] dark:text-[#CBBBA8]/70 ${sizeClass} ${className}`}
      >
        <ImageIcon className="h-5 w-5" />
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Preview photo of ${title || alt}`}
        className={`group relative shrink-0 cursor-pointer overflow-hidden border border-[#DFD2C0] bg-[#F2E9DC] p-0 transition-all hover:border-[#C08045] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C08045] dark:border-[#F2E9DC]/15 dark:bg-[#2B211C] ${sizeClass} ${className}`}
      >
        <img
          src={cleanSrc}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#15100D]/0 text-white opacity-0 transition-all duration-200 group-hover:bg-[#15100D]/35 group-hover:opacity-100 group-focus-visible:bg-[#15100D]/35 group-focus-visible:opacity-100"
        >
          <ZoomIn className="h-4 w-4 drop-shadow-xs" />
        </span>
      </button>

      <ItemImageLightbox
        open={open}
        src={cleanSrc}
        alt={alt}
        title={title || alt}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

export interface ItemDetailGalleryProps {
  images: string[];
  itemName: string;
}

/**
 * Clickable gallery for the item detail page (/items/[id]) with full-screen lightbox preview.
 */
export function ItemDetailGallery({
  images,
  itemName,
}: ItemDetailGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const activeImage = images[activeIndex] ?? images[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#e5dfd4] bg-white shadow-xs dark:border-[#F2E9DC]/12 dark:bg-[#1F1713]">
        {activeImage ? (
          <button
            type="button"
            onClick={() => setPreviewSrc(activeImage)}
            aria-label={`Open full-size photo of ${itemName}`}
            className="group relative block h-full w-full cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C08045]"
          >
            <Image
              src={activeImage}
              alt={itemName}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#15100D]/70 px-3 py-1.5 text-xs font-semibold text-[#F2E9DC] backdrop-blur-xs transition-opacity group-hover:bg-[#15100D]/85">
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview photo</span>
            </span>
          </button>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#ece6dc] text-sm text-[#8a867e] dark:bg-[#261D18] dark:text-[#CBBBA8]">
            <ImageIcon className="h-8 w-8 opacity-60" aria-hidden="true" />
            <span>No photograph uploaded</span>
          </div>
        )}
      </div>

      {images.length > 1 ? (
        <div className="grid grid-cols-4 gap-3">
          {images.map((url, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={url}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setPreviewSrc(url);
                }}
                aria-label={`Preview ${itemName} photo ${idx + 1}`}
                className={`relative aspect-square cursor-pointer overflow-hidden rounded-xl border bg-white p-0 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C08045] dark:bg-[#1F1713] ${
                  isSelected
                    ? "border-[#C08045] ring-2 ring-[#C08045]/35"
                    : "border-[#e5dfd4] hover:border-[#C08045]/60 dark:border-[#F2E9DC]/12"
                }`}
              >
                <Image
                  src={url}
                  alt={`${itemName} photo ${idx + 1}`}
                  fill
                  sizes="(max-width: 1024px) 25vw, 14vw"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      ) : null}

      <ItemImageLightbox
        open={Boolean(previewSrc)}
        src={previewSrc || ""}
        alt={itemName}
        title={itemName}
        onClose={() => setPreviewSrc(null)}
      />
    </div>
  );
}
