"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { AntlersLogo } from "@/components/shared/AntlersLogo";
import { GoogleSignInButton } from "@/features/authentication/components/GoogleSignInButton";

const navLinks = [
  { label: "What We Offer", href: "#pillars" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Swap Game", href: "#swap-game" },
  { label: "Community", href: "#community" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6">
      <nav
        aria-label="Primary Navigation"
        className={`mx-auto flex max-w-6xl items-center justify-between rounded-full px-4 py-2.5 transition-all duration-300 sm:px-6 ${
          scrolled
            ? "glass-panel shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
            : "border border-transparent bg-transparent"
        }`}
      >
        <Link
          href="/"
          className="group inline-flex items-center focus-visible:outline-none"
        >
          <AntlersLogo size="sm" showTagline />
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-[#a3b0aa] transition-colors hover:bg-white/[0.05] hover:text-[#f5f3ee]"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <GoogleSignInButton variant="outline" size="md" />
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#f5f3ee] transition hover:bg-white/[0.08] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="glass-panel mx-auto mt-3 max-w-6xl rounded-3xl p-4 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-2xl px-4 py-3 text-sm font-medium text-[#f5f3ee] transition hover:bg-white/[0.06]"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 pt-2 border-t border-white/10">
                <GoogleSignInButton variant="primary" size="md" className="w-full" />
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
