"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import {
  ANTLERS_ADMIN_NAV_GROUP,
  ANTLERS_NAV_GROUPS,
  type NavItem,
} from "@/components/shell/navigation.config";
import { RoleModeSwitcher } from "@/components/shell/RoleModeSwitcher";
import { useAuth } from "@/features/authentication/context/AuthContext";
import {
  ANTLERS_FAST_TRANSITION,
  ANTLERS_SIDEBAR_SPRING,
} from "@/lib/motion/presets";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";

interface AntlersSidebarProps {
  /** Landing mode hides the persistent desktop sidebar and exposes a minimal floating trigger */
  isLanding: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  drawerOpen: boolean;
  onSetDrawerOpen: (open: boolean) => void;
}

export function AntlersSidebar({
  isLanding,
  collapsed,
  onToggleCollapse,
  drawerOpen,
  onSetDrawerOpen,
}: AntlersSidebarProps) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const {
    user,
    isAuthenticated,
    isAuthenticating,
    isSigningOut,
    triggerGoogleSignIn,
    signOut,
  } = useAuth();

  // Close mobile/floating drawer on route change
  useEffect(() => {
    onSetDrawerOpen(false);
  }, [pathname, onSetDrawerOpen]);

  // Close drawer on Escape key & lock background scroll while open on mobile
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSetDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen, onSetDrawerOpen]);

  const isAdminRoute = pathname.startsWith("/admin");
  const activeNavGroups =
    user?.isAdmin && isAdminRoute
      ? [ANTLERS_ADMIN_NAV_GROUP, ...ANTLERS_NAV_GROUPS]
      : user?.isAdmin
        ? [...ANTLERS_NAV_GROUPS, ANTLERS_ADMIN_NAV_GROUP]
        : ANTLERS_NAV_GROUPS;

  const isActive = (item: NavItem) => {
    if (item.external || item.href.includes("#") || item.href.includes("?")) {
      return false;
    }
    if (item.matchExact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const renderNavItem = (item: NavItem, compact: boolean) => {
    const Icon = item.icon;
    const active = isActive(item);

    const baseClasses = `group relative flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200 ${
      compact ? "justify-center px-2" : ""
    } ${
      active
        ? "text-[#faf6f1]"
        : "text-[#cfc3b6] hover:bg-[#faf6f1]/[0.06] hover:text-[#faf6f1]"
    }`;

    const activePill = active ? (
      <motion.span
        layoutId={compact ? "antlers-nav-active-rail" : "antlers-nav-active"}
        transition={prefersReducedMotion ? { duration: 0.1 } : ANTLERS_SIDEBAR_SPRING}
        className="absolute inset-0 rounded-xl border border-[#d99b52]/35 bg-[#d99b52]/15"
      />
    ) : null;

    const iconEl = (
      <Icon
        className={`relative z-10 h-[18px] w-[18px] shrink-0 transition-colors ${
          active
            ? "text-[#ecc086]"
            : "text-[#a6988a] group-hover:text-[#ecc086]"
        }`}
        aria-hidden="true"
      />
    );

    const labelEl = !compact ? (
      <span className="relative z-10 flex-1 truncate">{item.label}</span>
    ) : null;

    if (item.external) {
      return (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          title={compact ? item.label : undefined}
          className={baseClasses}
          onClick={() => onSetDrawerOpen(false)}
        >
          {iconEl}
          {labelEl}
          {!compact ? (
            <ArrowUpRight
              className="relative z-10 h-3.5 w-3.5 text-[#a6988a] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ecc086]"
              aria-hidden="true"
            />
          ) : null}
        </a>
      );
    }

    if (item.requiresAuth && !isAuthenticated) {
      return (
        <button
          key={item.id}
          type="button"
          disabled={isAuthenticating}
          title={compact ? `${item.label} (Sign in with Google)` : undefined}
          onClick={() => {
            onSetDrawerOpen(false);
            void triggerGoogleSignIn(item.href);
          }}
          className={`${baseClasses} w-full cursor-pointer border-0 bg-transparent text-left`}
        >
          {iconEl}
          {labelEl}
        </button>
      );
    }

    return (
      <Link
        key={item.id}
        href={item.href}
        title={compact ? item.label : undefined}
        className={baseClasses}
        onClick={() => onSetDrawerOpen(false)}
      >
        {activePill}
        {iconEl}
        {labelEl}
      </Link>
    );
  };

  const renderAuthFooter = (compact: boolean) => {
    if (isAuthenticated && user) {
      return (
        <div className="border-t border-[#faf6f1]/10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div
            className={`flex items-center gap-2.5 rounded-xl bg-[#faf6f1]/[0.04] p-2 ${
              compact ? "justify-center" : ""
            }`}
          >
            {user.photoURL ? (
              <Image
                src={user.photoURL}
                alt={user.displayName}
                width={32}
                height={32}
                className="h-8 w-8 shrink-0 rounded-full border border-[#d99b52]/35 object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#a87947] text-xs font-bold text-[#faf6f1]">
                {(user.displayName || "U").charAt(0).toUpperCase()}
              </span>
            )}
            {!compact ? (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#faf6f1]">
                  {user.displayName}
                </p>
                <p className="truncate text-[11px] text-[#a6988a]">
                  {user.role}
                </p>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            disabled={isSigningOut}
            title={compact ? "Sign Out" : undefined}
            onClick={() => void signOut()}
            className={`mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#faf6f1]/12 bg-transparent px-3 py-2 text-xs font-semibold text-[#cfc3b6] transition-colors hover:border-[#d99b52]/40 hover:bg-[#faf6f1]/[0.06] hover:text-[#faf6f1] disabled:opacity-60`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {!compact ? (
              <span>{isSigningOut ? "Signing out..." : "Sign Out"}</span>
            ) : null}
          </button>
        </div>
      );
    }

    return (
      <div className="border-t border-[#faf6f1]/10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          disabled={isAuthenticating}
          title={compact ? "Login with Google" : undefined}
          onClick={() => void triggerGoogleSignIn(pathname || "/home")}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#d99b52]/50 bg-[#d99b52]/15 px-3 py-2.5 text-sm font-semibold text-[#faf6f1] transition-colors hover:bg-[#d99b52] hover:text-[#120f0d] disabled:opacity-60"
        >
          <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!compact ? (
            <span>{isAuthenticating ? "Signing in..." : "Login"}</span>
          ) : null}
        </button>
      </div>
    );
  };

  return (
    <>
      {/* 1. LANDING PAGE (/): Minimal Floating Antlers-Branded Navigation + Drawer Trigger */}
      {isLanding ? (
        <header className="fixed inset-x-0 top-0 z-50 px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <Link
              href="/"
              className="group inline-flex items-center gap-3 text-[#faf6f1] no-underline"
            >
              <Image
                src={ANTLERS_MEDIA.logoSmall}
                alt="Antlers Logo"
                width={46}
                height={46}
                priority
                className="h-11 w-auto object-contain sm:h-12"
              />
              <span className="font-[family-name:var(--font-montserrat)] text-xl font-bold tracking-[0.14em] text-[#faf6f1] drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)] sm:text-2xl">
                ANTLERS
              </span>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
              <nav
                aria-label="Landing Quick Links"
                className="hidden items-center gap-1 rounded-full border border-[#faf6f1]/15 bg-[#120f0d]/55 px-2 py-1 backdrop-blur-md md:flex"
              >
                <Link
                  href="/home"
                  className="rounded-full px-4 py-1.5 text-sm font-medium text-[#faf6f1] transition-colors hover:bg-[#faf6f1]/10"
                >
                  Home
                </Link>
                <a
                  href="mailto:dadialanavjotsingh@gmail.com"
                  className="rounded-full px-4 py-1.5 text-sm font-medium text-[#cfc3b6] transition-colors hover:bg-[#faf6f1]/10 hover:text-[#faf6f1]"
                >
                  Contact
                </a>
                {isAuthenticated ? (
                  <Link
                    href="/dashboard"
                    className="rounded-full bg-[#d99b52]/20 px-4 py-1.5 text-sm font-semibold text-[#ecc086] transition-colors hover:bg-[#d99b52] hover:text-[#120f0d]"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={isAuthenticating}
                    onClick={() => void triggerGoogleSignIn("/home")}
                    className="cursor-pointer rounded-full bg-[#d99b52]/20 px-4 py-1.5 text-sm font-semibold text-[#faf6f1] transition-colors hover:bg-[#d99b52] hover:text-[#120f0d] disabled:opacity-60"
                  >
                    {isAuthenticating ? "Signing in..." : "Login"}
                  </button>
                )}
              </nav>

              <button
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                onClick={() => onSetDrawerOpen(true)}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#faf6f1]/20 bg-[#120f0d]/65 text-[#faf6f1] backdrop-blur-md transition-colors hover:border-[#d99b52]/60 hover:bg-[#1a1411]"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
      ) : (
        <>
          {/* 2. APP PAGES (Mobile): Compact Sticky Top Bar */}
          <header className="sticky top-0 z-40 flex min-h-16 items-center justify-between gap-2 border-b border-[#faf6f1]/10 bg-[#16110e]/95 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-md sm:px-4 lg:hidden">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                aria-label="Open sidebar navigation"
                aria-expanded={drawerOpen}
                onClick={() => onSetDrawerOpen(true)}
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#faf6f1]/12 bg-[#faf6f1]/[0.04] text-[#faf6f1] transition-colors hover:bg-[#faf6f1]/10"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <Link
                href="/home"
                className="inline-flex min-w-0 items-center gap-2 text-[#faf6f1] no-underline sm:gap-2.5"
              >
                <Image
                  src={ANTLERS_MEDIA.logoSmall}
                  alt="Antlers Logo"
                  width={34}
                  height={34}
                  className="h-8 w-auto shrink-0 object-contain"
                />
                <span className="truncate font-[family-name:var(--font-playfair)] text-base font-bold tracking-[0.12em] text-[#f5efe9] sm:text-lg sm:tracking-[0.14em]">
                  ANTLERS
                </span>
              </Link>
            </div>

            {isAuthenticated && user ? (
              <Link
                href="/dashboard"
                aria-label={`Open dashboard for ${user.displayName}`}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-[#d99b52]/30 bg-[#faf6f1]/[0.05] px-2 py-1 text-xs font-semibold text-[#faf6f1] sm:px-2.5"
              >
                {user.photoURL ? (
                  <Image
                    src={user.photoURL}
                    alt={user.displayName}
                    width={26}
                    height={26}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#a87947] text-[11px] font-bold">
                    {(user.displayName || "U").charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[92px] truncate min-[380px]:inline">
                  {user.displayName}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={isAuthenticating}
                onClick={() => void triggerGoogleSignIn(pathname || "/home")}
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#d99b52]/50 bg-[#d99b52]/15 px-3.5 py-1.5 text-xs font-semibold text-[#faf6f1] transition-colors hover:bg-[#d99b52] hover:text-[#120f0d]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAuthenticating ? "..." : "Login"}</span>
              </button>
            )}
          </header>

          {/* 3. APP PAGES (Desktop): Persistent Collapsible Antlers Sidebar */}
          <motion.aside
            aria-label="Primary Sidebar Navigation"
            initial={false}
            animate={{ width: collapsed ? 76 : 248 }}
            transition={
              prefersReducedMotion ? { duration: 0.1 } : ANTLERS_SIDEBAR_SPRING
            }
            className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-[#faf6f1]/10 bg-[#16110e] text-[#faf6f1] lg:flex"
          >
            {/* Brand Header */}
            <div
              className={`flex h-16 items-center border-b border-[#faf6f1]/10 px-3 ${
                collapsed ? "justify-center" : "justify-between"
              }`}
            >
              <Link
                href="/home"
                className="inline-flex min-w-0 items-center gap-2.5 text-[#faf6f1] no-underline"
              >
                <Image
                  src={ANTLERS_MEDIA.logoSmall}
                  alt="Antlers Logo"
                  width={36}
                  height={36}
                  priority
                  className="h-9 w-auto shrink-0 object-contain"
                />
                {!collapsed ? (
                  <span className="truncate font-[family-name:var(--font-playfair)] text-xl font-bold tracking-[0.14em] text-[#f5efe9]">
                    ANTLERS
                  </span>
                ) : null}
              </Link>

              {!collapsed ? (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Collapse sidebar"
                  aria-expanded={!collapsed}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#a6988a] transition-colors hover:bg-[#faf6f1]/[0.06] hover:text-[#faf6f1]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {/* Expand button when collapsed */}
            {collapsed ? (
              <div className="flex justify-center border-b border-[#faf6f1]/10 py-2">
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Expand sidebar"
                  aria-expanded={!collapsed}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#a6988a] transition-colors hover:bg-[#faf6f1]/[0.06] hover:text-[#faf6f1]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}

            {/* Mode Switcher (Allowlisted Admins Only) */}
            {user?.isAdmin ? (
              <div
                className={`border-b border-[#faf6f1]/10 px-2.5 py-2.5 ${
                  collapsed ? "flex justify-center" : ""
                }`}
              >
                <RoleModeSwitcher compact={collapsed} tone="dark" />
              </div>
            ) : null}

            {/* Navigation Groups */}
            <nav
              aria-label="Antlers Sections"
              className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4"
            >
              {activeNavGroups.map((group) => (
                <div key={group.id}>
                  {!collapsed ? (
                    <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#a6988a]/80">
                      {group.label}
                    </p>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="mx-3 mb-2 h-px bg-[#faf6f1]/10"
                    />
                  )}
                  <div className="space-y-1">
                    {group.items.map((item) => renderNavItem(item, collapsed))}
                  </div>
                </div>
              ))}
            </nav>

            {renderAuthFooter(collapsed)}
          </motion.aside>
        </>
      )}

      {/* 4. SLIDE-OUT DRAWER (Used by Mobile everywhere + Landing floating menu trigger) */}
      <AnimatePresence>
        {drawerOpen ? (
          <div className="fixed inset-0 z-[80] flex">
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={ANTLERS_FAST_TRANSITION}
              onClick={() => onSetDrawerOpen(false)}
              className="fixed inset-0 bg-[#0b0807]/75 backdrop-blur-xs"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Antlers Navigation Drawer"
              initial={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
              transition={
                prefersReducedMotion ? { duration: 0.15 } : ANTLERS_SIDEBAR_SPRING
              }
              className="relative z-10 flex h-dvh w-[276px] max-w-[84vw] flex-col border-r border-[#faf6f1]/12 bg-[#16110e] text-[#faf6f1] shadow-2xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-[#faf6f1]/10 px-4">
                <Link
                  href="/home"
                  onClick={() => onSetDrawerOpen(false)}
                  className="inline-flex items-center gap-2.5 text-[#faf6f1] no-underline"
                >
                  <Image
                    src={ANTLERS_MEDIA.logoSmall}
                    alt="Antlers Logo"
                    width={36}
                    height={36}
                    className="h-9 w-auto object-contain"
                  />
                  <span className="font-[family-name:var(--font-playfair)] text-xl font-bold tracking-[0.14em] text-[#f5efe9]">
                    ANTLERS
                  </span>
                </Link>

                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => onSetDrawerOpen(false)}
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[#a6988a] transition-colors hover:bg-[#faf6f1]/10 hover:text-[#faf6f1]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {user?.isAdmin ? (
                <div className="border-b border-[#faf6f1]/10 px-3 py-3">
                  <RoleModeSwitcher
                    tone="dark"
                    onSwitch={() => onSetDrawerOpen(false)}
                  />
                </div>
              ) : null}

              <nav
                aria-label="Mobile Navigation"
                className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
              >
                {activeNavGroups.map((group) => (
                  <div key={group.id}>
                    <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#a6988a]/80">
                      {group.label}
                    </p>
                    <div className="space-y-1">
                      {group.items.map((item) => renderNavItem(item, false))}
                    </div>
                  </div>
                ))}
              </nav>

              {renderAuthFooter(false)}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
