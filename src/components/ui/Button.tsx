import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[#f5f3ee] text-[#0b100e] hover:bg-[#ecc086] shadow-[0_8px_30px_rgba(217,155,82,0.18)]",
  secondary:
    "bg-[#d99b52] text-[#0b100e] hover:bg-[#ecc086] shadow-[0_8px_30px_rgba(217,155,82,0.25)]",
  outline:
    "border border-white/15 bg-white/[0.03] text-[#f5f3ee] hover:border-[#d99b52]/60 hover:bg-white/[0.07]",
  ghost: "text-[#a3b0aa] hover:text-[#f5f3ee] hover:bg-white/[0.05]",
};

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d99b52] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b100e] disabled:pointer-events-none disabled:opacity-50";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

interface LinkButtonProps {
  href: string;
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
}

export function LinkButton({
  href,
  variant = "primary",
  className = "",
  children,
}: LinkButtonProps) {
  return (
    <Link
      href={href}
      className={`${baseStyles} ${variantStyles[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}
