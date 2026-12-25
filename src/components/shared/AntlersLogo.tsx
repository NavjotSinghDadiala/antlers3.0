interface AntlersLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

const sizeMap = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
};

/**
 * Renders the original Antlers brand logo copied from Antlers 2.0
 * into `public/branding/Antlers_logo.png`.
 */
export function AntlersLogo({
  size = "md",
  showTagline = false,
}: AntlersLogoProps) {
  return (
    <span className="inline-flex items-center gap-3">
      <img
        src="/branding/Antlers_logo.png"
        alt="Antlers Logo"
        className={`${sizeMap[size]} object-contain transition-transform duration-300 group-hover:scale-105`}
      />
      <span className="flex flex-col">
        <span className="font-[family-name:var(--font-jakarta)] text-base font-bold tracking-[0.18em] text-[#f5f3ee]">
          ANTLERS
        </span>
        {showTagline ? (
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#a3b0aa]">
            Community Sharing
          </span>
        ) : null}
      </span>
    </span>
  );
}
