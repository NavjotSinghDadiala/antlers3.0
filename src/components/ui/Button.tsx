import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[#B85D42] text-white hover:bg-[#9F4C34] shadow-[0_8px_24px_rgba(184,93,66,0.22)] dark:bg-[#f5f3ee] dark:text-[#0b100e] dark:hover:bg-[#ecc086] dark:shadow-[0_8px_30px_rgba(217,155,82,0.18)]",
  secondary:
    "bg-[#ECF5F6] text-[#356F76] hover:bg-[#DCEEEF] border border-[#CBE2E5] dark:border-transparent dark:bg-[#d99b52] dark:text-[#0b100e] dark:hover:bg-[#ecc086] dark:shadow-[0_8px_30px_rgba(217,155,82,0.25)]",
  outline:
    "border border-[#E8DFD1] bg-white/85 text-[#34352F] hover:border-[#D47D61] hover:bg-[#FCEEE9] dark:border-white/15 dark:bg-white/[0.03] dark:text-[#f5f3ee] dark:hover:border-[#d99b52]/60 dark:hover:bg-white/[0.07]",
  ghost:
    "text-[#63625A] hover:text-[#B85D42] hover:bg-[#FCEEE9]/70 dark:text-[#a3b0aa] dark:hover:text-[#f5f3ee] dark:hover:bg-white/[0.05]",
};

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#244B38] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-[#d99b52] dark:focus-visible:ring-offset-[#0b100e] disabled:pointer-events-none disabled:opacity-50";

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
