import Link from "next/link";
import { AntlersLogo } from "@/components/shared/AntlersLogo";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#080c0a]">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-14 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-sm">
          <Link href="/" className="group inline-flex items-center">
            <AntlersLogo size="sm" />
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-[#a3b0aa]">
            The community-driven sharing platform for lending, borrowing, and
            swapping items. Where Everything Begins.
          </p>
        </div>

        <div className="flex flex-wrap gap-8 text-sm text-[#a3b0aa]">
          <a href="#pillars" className="transition hover:text-[#f5f3ee]">
            What We Offer
          </a>
          <a href="#how-it-works" className="transition hover:text-[#f5f3ee]">
            How It Works
          </a>
          <a href="#swap-game" className="transition hover:text-[#f5f3ee]">
            Swap Game
          </a>
          <a
            href="https://blog.antlers.click/"
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-[#f5f3ee]"
          >
            Blog
          </a>
        </div>
      </div>

      <div className="border-t border-white/[0.05] px-6 py-5 text-center text-xs text-[#6f7e77]">
        © {new Date().getFullYear()} Antlers 3.0. Built for trusted community
        resource sharing.
      </div>
    </footer>
  );
}
