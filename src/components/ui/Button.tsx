import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[#244B38] text-white hover:bg-[#315C43] shadow-[0_8px_24px_rgba(36,75,56,0.18)] dark:bg-[#f5f3ee] dark:text-[#0b100e] dark:hover:bg-[#ecc086] dark:shadow-[0_8px_30px_rgba(217,155,82,0.18)]",
  secondary:
    "bg-[#E9F1E7] text-[#244B38] hover:bg-[#DCE8D8] border border-[#A9BCA0]/60 dark:border-transparent dark:bg-[#d99b52] dark:text-[#0b100e] dark:hover:bg-[#ecc086] dark:shadow-[0_8px_30px_rgba(217,155,82,0.25)]",
  outline:
    "border border-[#29332D]/18 bg-white/80 text-[#29332D] hover:border-[#244B38]/50 hover:bg-[#E9F1E7]/70 dark:border-white/15 dark:bg-white/[0.03] dark:text-[#f5f3ee] dark:hover:border-[#d99b52]/60 dark:hover:bg-white/[0.07]",
  ghost:
    "text-[#5B665E] hover:text-[#244B38] hover:bg-[#E9F1E7]/60 dark:text-[#a3b0aa] dark:hover:text-[#f5f3ee] dark:hover:bg-white/[0.05]",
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
