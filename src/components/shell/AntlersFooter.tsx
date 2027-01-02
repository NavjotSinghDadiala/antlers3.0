"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUp,
  Compass,
  Gamepad2,
  Gift,
  HandHelping,
  Info,
  LayoutDashboard,
  LogIn,
  PackageOpen,
  PlusCircle,
  Repeat,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";

const EXPLORE_LINKS = [
  { label: "Welcome", href: "/", icon: Sparkles },
  { label: "Discover", href: "/home", icon: Compass },
  { label: "How It Works", href: "/how-it-works", icon: Info },
  { label: "Games", href: "/games", icon: Gamepad2 },
  { label: "Mystery Box", href: "/games/mystery-box", icon: Gift },
  { label: "Swap Events", href: "/swap-events", icon: Repeat },
] as const;

export function AntlersFooter() {
  const pathname = usePathname();
  const { user, isAuthenticated, isAuthenticating, triggerGoogleSignIn } =
    useAuth();

  const currentYear = new Date().getFullYear();

  const scrollToTop = () => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  return (
    <footer
      aria-label="Site footer"
      className="relative overflow-hidden border-t border-[#E8DFD1] bg-[#F6F0E6] text-[#34352F] dark:border-[#faf6f1]/10 dark:bg-[#16110e] dark:text-[#faf6f1]"
    >
      {/* Subtle ambient editorial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#FCEEE9]/80 blur-3xl dark:bg-[#d99b52]/[0.07]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[#FBF5E4]/80 blur-3xl dark:bg-[#a87947]/[0.06]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-12 sm:px-6 lg:px-10 lg:pt-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: Brand Identity */}
          <div className="sm:col-span-2 lg:col-span-6">
            <Link
              href="/home"
              className="group inline-flex items-center gap-3 text-[#34352F] no-underline dark:text-[#faf6f1]"
            >
              <Image
                src={ANTLERS_MEDIA.logoSmall}
                alt="Antlers Logo"
                width={44}
                height={44}
                loading="lazy"
                className="h-10 w-auto shrink-0 object-contain transition-transform duration-200 group-hover:scale-105"
              />
              <div>
                <span className="block font-[family-name:var(--font-playfair)] text-xl font-bold tracking-[0.14em] text-[#34352F] dark:text-[#faf6f1]">
                  ANTLERS
                </span>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B85D42] dark:text-[#ecc086]">
                  Where Everything Begins
                </span>
              </div>
            </Link>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6]">
              A trusted neighborhood sharing circle to borrow what you need,
              lend what sits idle, and connect through community swaps and
              Mystery Box exchanges.
            </p>

            {/* Primary quick actions */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href="/home"
                className="antlers-btn-interactive inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#B85D42] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#9F4C34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D42] dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086] dark:focus-visible:outline-[#d99b52]"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Explore Items</span>
              </Link>

              {isAuthenticated ? (
                <Link
                  href="/items/new"
                  className="antlers-btn-outline-interactive inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#E8DFD1] bg-white/90 px-4 py-2 text-xs font-semibold text-[#34352F] hover:border-[#D47D61] hover:bg-[#FCEEE9] hover:text-[#B85D42] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D42] dark:border-[#faf6f1]/15 dark:bg-[#faf6f1]/[0.04] dark:text-[#faf6f1] dark:hover:border-[#d99b52]/50 dark:hover:bg-[#d99b52]/15 dark:hover:text-[#ecc086]"
                >
                  <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>List an Item</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={isAuthenticating}
                  onClick={() => void triggerGoogleSignIn(pathname || "/home")}
                  className="antlers-btn-outline-interactive inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#E8DFD1] bg-white/90 px-4 py-2 text-xs font-semibold text-[#34352F] hover:border-[#D47D61] hover:bg-[#FCEEE9] hover:text-[#B85D42] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D42] dark:border-[#faf6f1]/15 dark:bg-[#faf6f1]/[0.04] dark:text-[#faf6f1] dark:hover:border-[#d99b52]/50 dark:hover:bg-[#d99b52]/15 dark:hover:text-[#ecc086]"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isAuthenticating ? "Signing in..." : "Sign in with Google"}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Column 2: Explore Navigation */}
          <nav
            aria-label="Explore Antlers"
            className="lg:col-span-3"
          >
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7D7B72] dark:text-[#a6988a]">
              Explore
            </h3>
            <ul className="mt-4 space-y-1.5">
              {EXPLORE_LINKS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`group inline-flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D42] dark:focus-visible:outline-[#d99b52] ${
                        active
                          ? "font-semibold text-[#B85D42] dark:text-[#ecc086]"
                          : "text-[#63625A] hover:text-[#B85D42] dark:text-[#cfc3b6] dark:hover:text-[#ecc086]"
                      }`}
                    >
                      <Icon
                        className="h-3.5 w-3.5 shrink-0 opacity-75 transition-opacity group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Column 3: Participate (Auth-Aware) */}
          <nav
            aria-label="Member actions"
            className="lg:col-span-3"
          >
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7D7B72] dark:text-[#a6988a]">
              Participate
            </h3>
            <ul className="mt-4 space-y-1.5">
              {isAuthenticated ? (
                <>
                  <li>
                    <Link
                      href="/dashboard"
                      className="group inline-flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 text-sm text-[#63625A] transition-colors hover:text-[#B85D42] dark:text-[#cfc3b6] dark:hover:text-[#ecc086]"
                    >
                      <LayoutDashboard
                        className="h-3.5 w-3.5 shrink-0 opacity-75 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <span>Dashboard</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/dashboard?intent=borrow"
                      className="group inline-flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 text-sm text-[#63625A] transition-colors hover:text-[#B85D42] dark:text-[#cfc3b6] dark:hover:text-[#ecc086]"
                    >
                      <PackageOpen
                        className="h-3.5 w-3.5 shrink-0 opacity-75 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <span>Borrow</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/dashboard?intent=lend"
                      className="group inline-flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 text-sm text-[#63625A] transition-colors hover:text-[#B85D42] dark:text-[#cfc3b6] dark:hover:text-[#ecc086]"
                    >
                      <HandHelping
                        className="h-3.5 w-3.5 shrink-0 opacity-75 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <span>Lend</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/items/new"
                      className="group inline-flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 text-sm text-[#63625A] transition-colors hover:text-[#B85D42] dark:text-[#cfc3b6] dark:hover:text-[#ecc086]"
                    >
                      <PlusCircle
                        className="h-3.5 w-3.5 shrink-0 opacity-75 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <span>List an Item</span>
                    </Link>
                  </li>
                  {user?.isAdmin ? (
                    <li>
                      <Link
                        href="/admin"
                        className="group inline-flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-[#B85D42] transition-colors hover:text-[#9F4C34] dark:text-[#ecc086] dark:hover:text-[#faf6f1]"
                      >
                        <ShieldCheck
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Admin Console</span>
                      </Link>
                    </li>
                  ) : null}
                </>
              ) : (
                <>
                  <li>
                    <button
                      type="button"
                      disabled={isAuthenticating}
                      onClick={() =>
                        void triggerGoogleSignIn(pathname || "/home")
                      }
                      className="group inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left text-sm text-[#63625A] transition-colors hover:text-[#B85D42] disabled:opacity-60 dark:text-[#cfc3b6] dark:hover:text-[#ecc086]"
                    >
                      <LogIn
                        className="h-3.5 w-3.5 shrink-0 opacity-75 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <span>Member Sign In</span>
                    </button>
                  </li>
                  <li>
                    <Link
                      href="/home"
                      className="group inline-flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 text-sm text-[#63625A] transition-colors hover:text-[#B85D42] dark:text-[#cfc3b6] dark:hover:text-[#ecc086]"
                    >
                      <Compass
                        className="h-3.5 w-3.5 shrink-0 opacity-75 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <span>Browse Collection</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/how-it-works"
                      className="group inline-flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 text-sm text-[#63625A] transition-colors hover:text-[#B85D42] dark:text-[#cfc3b6] dark:hover:text-[#ecc086]"
                    >
                      <Info
                        className="h-3.5 w-3.5 shrink-0 opacity-75 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <span>Sharing Guidelines</span>
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>
        </div>

        {/* Bottom Legal & Utility Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#E8DFD1] pt-6 text-xs text-[#7D7B72] dark:border-[#faf6f1]/10 dark:text-[#a6988a] sm:flex-row">
          <p className="text-center sm:text-left">
            © {currentYear} Antlers — Where Everything Begins.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 sm:justify-end">
            <span className="hidden text-[11px] tracking-wide sm:inline">
              Borrow · Lend · Swap · Play
            </span>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[#E8DFD1] bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-[#34352F] transition-colors hover:border-[#D47D61] hover:bg-[#FCEEE9] hover:text-[#B85D42] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B85D42] dark:border-[#faf6f1]/12 dark:bg-[#faf6f1]/[0.04] dark:text-[#cfc3b6] dark:hover:border-[#d99b52]/40 dark:hover:bg-[#d99b52]/15 dark:hover:text-[#faf6f1]"
            >
              <span>Top</span>
              <ArrowUp className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
