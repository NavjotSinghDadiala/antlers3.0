import Image from "next/image";
import Link from "next/link";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";

interface AntlersLogoProps {
  compact?: boolean;
  href?: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES = {
  sm: "h-8 w-8",
  md: "h-9 w-9 sm:h-10 sm:w-10",
  lg: "h-12 w-12 sm:h-14 sm:w-14",
} as const;

export function AntlersLogo({
  compact = false,
  href = "/",
  size = "md",
}: AntlersLogoProps) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-3 focus:outline-none"
      aria-label="Antlers Home"
    >
      <Image
        src={ANTLERS_MEDIA.logoSmall}
        alt="Antlers emblem"
        width={56}
        height={56}
        className={`${SIZE_CLASSES[size]} shrink-0 object-contain transition-transform duration-300 group-hover:scale-105`}
      />
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-[family-name:var(--font-montserrat)] text-base font-bold tracking-[0.2em] text-[#244B38] dark:text-[#f5f3ee] sm:text-lg">
            ANTLERS
          </span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#687C50] dark:text-[#a3b0aa]">
            Where Everything Begins
          </span>
        </div>
      )}
    </Link>
  );
}
