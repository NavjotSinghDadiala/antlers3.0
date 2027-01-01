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
import { ThemeToggle } from "@/components/shell/ThemeToggle";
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
  const rawNavGroups =
    user?.isAdmin && isAdminRoute
      ? [ANTLERS_ADMIN_NAV_GROUP, ...ANTLERS_NAV_GROUPS]
      : user?.isAdmin
        ? [...ANTLERS_NAV_GROUPS, ANTLERS_ADMIN_NAV_GROUP]
        : ANTLERS_NAV_GROUPS;

  // Hide auth-only navigation items (Borrow, Lend, Dashboard, Admin) until signed in
  const activeNavGroups = rawNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.requiresAuth || isAuthenticated),
    }))
    .filter((group) => group.items.length > 0);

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
        ? "text-[#B85D42] dark:text-[#faf6f1]"
        : "text-[#63625A] hover:bg-[#F6F0E6] hover:text-[#34352F] dark:text-[#cfc3b6] dark:hover:bg-[#faf6f1]/[0.06] dark:hover:text-[#faf6f1]"
    }`;

    const activePill = active ? (
      <motion.span
        layoutId={compact ? "antlers-nav-active-rail" : "antlers-nav-active"}
        transition={prefersReducedMotion ? { duration: 0.1 } : ANTLERS_SIDEBAR_SPRING}
        className="absolute inset-0 rounded-xl border border-[#F0CBBF] bg-[#FCEEE9] shadow-2xs dark:border-[#d99b52]/35 dark:bg-[#d99b52]/15 dark:shadow-none"
      />
    ) : null;

    const iconEl = (
      <Icon
        className={`relative z-10 h-[18px] w-[18px] shrink-0 transition-colors ${
          active
            ? "text-[#B85D42] dark:text-[#ecc086]"
            : "text-[#7D7B72] group-hover:text-[#B85D42] dark:text-[#a6988a] dark:group-hover:text-[#ecc086]"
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
              className="relative z-10 h-3.5 w-3.5 text-[#737D74] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#244B38] dark:text-[#a6988a] dark:group-hover:text-[#ecc086]"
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
    return (
      <div className="space-y-2 border-t border-[#E8E8DF] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-[#faf6f1]/10">
        <div className={compact ? "flex justify-center" : ""}>
          <ThemeToggle compact={compact} />
        </div>

        {isAuthenticated && user ? (
          <>
            <div
              className={`flex items-center gap-2.5 rounded-xl border border-[#E8E8DF] bg-white p-2 dark:border-transparent dark:bg-[#faf6f1]/[0.04] ${
                compact ? "justify-center" : ""
              }`}
            >
              {user.photoURL ? (
                <Image
                  src={user.photoURL}
                  alt={user.displayName}
                  width={32}
                  height={32}
                  className="h-8 w-8 shrink-0 rounded-full border border-[#A9BCA0]/60 object-cover dark:border-[#d99b52]/35"
                />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#244B38] text-xs font-bold text-white dark:bg-[#a87947] dark:text-[#faf6f1]">
                  {(user.displayName || "U").charAt(0).toUpperCase()}
                </span>
              )}
              {!compact ? (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#29332D] dark:text-[#faf6f1]">
                    {user.displayName}
                  </p>
                  <p className="truncate text-[11px] text-[#737D74] dark:text-[#a6988a]">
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
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E8E8DF] bg-white px-3 py-2 text-xs font-semibold text-[#5B665E] transition-colors hover:border-[#244B38]/35 hover:bg-[#E9F1E7] hover:text-[#244B38] disabled:opacity-60 dark:border-[#faf6f1]/12 dark:bg-transparent dark:text-[#cfc3b6] dark:hover:border-[#d99b52]/40 dark:hover:bg-[#faf6f1]/[0.06] dark:hover:text-[#faf6f1]"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {!compact ? (
                <span>{isSigningOut ? "Signing out..." : "Sign Out"}</span>
              ) : null}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={isAuthenticating}
            title={compact ? "Login with Google" : undefined}
            onClick={() => void triggerGoogleSignIn(pathname || "/home")}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#B85D42] bg-[#B85D42] px-3 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#9F4C34] disabled:opacity-60 dark:border-[#d99b52]/50 dark:bg-[#d99b52]/15 dark:text-[#faf6f1] dark:hover:bg-[#d99b52] dark:hover:text-[#120f0d]"
          >
            <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!compact ? (
              <span>{isAuthenticating ? "Signing in..." : "Login"}</span>
            ) : null}
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      {/* 1. LANDING PAGE (/): Minimal Floating Antlers-Branded Navigation + Theme Toggle + Drawer Trigger */}
      {isLanding ? (
        <header className="fixed inset-x-0 top-0 z-50 px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <Link
              href="/"
              className="group inline-flex items-center gap-3 rounded-full border border-[#29332D]/10 bg-white/80 px-3 py-1.5 text-[#29332D] shadow-xs backdrop-blur-md no-underline transition-colors hover:bg-white dark:border-transparent dark:bg-transparent dark:px-0 dark:py-0 dark:text-[#faf6f1] dark:shadow-none dark:backdrop-blur-none"
            >
              <Image
                src={ANTLERS_MEDIA.logoSmall}
                alt="Antlers Logo"
                width={46}
                height={46}
                priority
                className="h-9 w-auto object-contain sm:h-11"
              />
              <span className="pr-1.5 font-[family-name:var(--font-montserrat)] text-lg font-bold tracking-[0.14em] text-[#34352F] dark:pr-0 dark:text-[#faf6f1] dark:drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)] sm:text-xl">
                ANTLERS
              </span>
            </Link>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <nav
                aria-label="Landing Quick Links"
                className="hidden items-center gap-1 rounded-full border border-[#E8DFD1] bg-white/86 px-2 py-1 shadow-xs backdrop-blur-md dark:border-[#faf6f1]/15 dark:bg-[#120f0d]/55 md:flex"
              >
                <Link
                  href="/home"
                  className="rounded-full px-4 py-1.5 text-sm font-medium text-[#34352F] transition-colors hover:bg-[#FCEEE9] hover:text-[#B85D42] dark:text-[#faf6f1] dark:hover:bg-[#faf6f1]/10"
                >
                  Home
                </Link>
                <a
                  href="mailto:dadialanavjotsingh@gmail.com"
                  className="rounded-full px-4 py-1.5 text-sm font-medium text-[#63625A] transition-colors hover:bg-[#FCEEE9] hover:text-[#B85D42] dark:text-[#cfc3b6] dark:hover:bg-[#faf6f1]/10 dark:hover:text-[#faf6f1]"
                >
                  Contact
                </a>
                {isAuthenticated ? (
                  <Link
                    href="/dashboard"
                    className="rounded-full bg-[#B85D42] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#9F4C34] dark:bg-[#d99b52]/20 dark:text-[#ecc086] dark:hover:bg-[#d99b52] dark:hover:text-[#120f0d]"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={isAuthenticating}
                    onClick={() => void triggerGoogleSignIn("/home")}
                    className="cursor-pointer rounded-full bg-[#B85D42] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#9F4C34] disabled:opacity-60 dark:bg-[#d99b52]/20 dark:text-[#faf6f1] dark:hover:bg-[#d99b52] dark:hover:text-[#120f0d]"
                  >
                    {isAuthenticating ? "Signing in..." : "Login"}
                  </button>
                )}
              </nav>

              <ThemeToggle compact />

              <button
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                onClick={() => onSetDrawerOpen(true)}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#29332D]/15 bg-white/85 text-[#29332D] shadow-xs backdrop-blur-md transition-colors hover:border-[#244B38]/40 hover:bg-[#E9F1E7] dark:border-[#faf6f1]/20 dark:bg-[#120f0d]/65 dark:text-[#faf6f1] dark:hover:border-[#d99b52]/60 dark:hover:bg-[#1a1411]"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
      ) : (
        <>
          {/* 2. APP PAGES (Mobile): Compact Sticky Top Bar */}
          <header className="sticky top-0 z-40 flex min-h-16 items-center justify-between gap-2 border-b border-[#E8E8DF] bg-[#F8F8F2]/92 px-3 pt-[env(safe-area-inset-top)] text-[#29332D] backdrop-blur-md dark:border-[#faf6f1]/10 dark:bg-[#16110e]/95 dark:text-[#faf6f1] sm:px-4 lg:hidden">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                aria-label="Open sidebar navigation"
                aria-expanded={drawerOpen}
                onClick={() => onSetDrawerOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E8E8DF] bg-white text-[#29332D] transition-colors hover:bg-[#E9F1E7] dark:border-[#faf6f1]/12 dark:bg-[#faf6f1]/[0.04] dark:text-[#faf6f1] dark:hover:bg-[#faf6f1]/10"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <Link
                href="/home"
                className="inline-flex min-w-0 items-center gap-2 text-[#29332D] no-underline dark:text-[#faf6f1] sm:gap-2.5"
              >
                <Image
                  src={ANTLERS_MEDIA.logoSmall}
                  alt="Antlers Logo"
                  width={34}
                  height={34}
                  className="h-8 w-auto shrink-0 object-contain"
                />
                <span className="truncate font-[family-name:var(--font-playfair)] text-base font-bold tracking-[0.12em] text-[#34352F] dark:text-[#f5efe9] sm:text-lg sm:tracking-[0.14em]">
                  ANTLERS
                </span>
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle compact />

              {isAuthenticated && user ? (
                <Link
                  href="/dashboard"
                  aria-label={`Open dashboard for ${user.displayName}`}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-[#DCE8D8] bg-white px-2 py-1 text-xs font-semibold text-[#29332D] shadow-2xs dark:border-[#d99b52]/30 dark:bg-[#faf6f1]/[0.05] dark:text-[#faf6f1] sm:px-2.5"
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
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#244B38] text-[11px] font-bold text-white dark:bg-[#a87947]">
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
                  className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#B85D42] bg-[#B85D42] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#9F4C34] dark:border-[#d99b52]/50 dark:bg-[#d99b52]/15 dark:text-[#faf6f1] dark:hover:bg-[#d99b52] dark:hover:text-[#120f0d]"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAuthenticating ? "..." : "Login"}</span>
                </button>
              )}
            </div>
          </header>

          {/* 3. APP PAGES (Desktop): Persistent Collapsible Antlers Sidebar */}
          <motion.aside
            aria-label="Primary Sidebar Navigation"
            initial={false}
            animate={{ width: collapsed ? 76 : 248 }}
            transition={
              prefersReducedMotion ? { duration: 0.1 } : ANTLERS_SIDEBAR_SPRING
            }
            className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-[#E8DFD1] bg-[#F8F5EF] text-[#34352F] dark:border-[#faf6f1]/10 dark:bg-[#16110e] dark:text-[#faf6f1] lg:flex"
          >
            {/* Brand Header */}
            <div
              className={`flex h-16 items-center border-b border-[#E8E8DF] px-3 dark:border-[#faf6f1]/10 ${
                collapsed ? "justify-center" : "justify-between"
              }`}
            >
              <Link
                href="/home"
                className="inline-flex min-w-0 items-center gap-2.5 text-[#29332D] no-underline dark:text-[#faf6f1]"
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
                  <span className="truncate font-[family-name:var(--font-playfair)] text-xl font-bold tracking-[0.14em] text-[#244B38] dark:text-[#f5efe9]">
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
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#737D74] transition-colors hover:bg-[#E9F1E7] hover:text-[#244B38] dark:text-[#a6988a] dark:hover:bg-[#faf6f1]/[0.06] dark:hover:text-[#faf6f1]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {/* Expand button when collapsed */}
            {collapsed ? (
              <div className="flex justify-center border-b border-[#E8E8DF] py-2 dark:border-[#faf6f1]/10">
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Expand sidebar"
                  aria-expanded={!collapsed}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#737D74] transition-colors hover:bg-[#E9F1E7] hover:text-[#244B38] dark:text-[#a6988a] dark:hover:bg-[#faf6f1]/[0.06] dark:hover:text-[#faf6f1]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}

            {/* Mode Switcher (Allowlisted Admins Only) */}
            {user?.isAdmin ? (
              <div
                className={`border-b border-[#E8E8DF] px-2.5 py-2.5 dark:border-[#faf6f1]/10 ${
                  collapsed ? "flex justify-center" : ""
                }`}
              >
                <RoleModeSwitcher compact={collapsed} />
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
                    <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#737D74] dark:text-[#a6988a]/80">
                      {group.label}
                    </p>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="mx-3 mb-2 h-px bg-[#E8E8DF] dark:bg-[#faf6f1]/10"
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
              className="fixed inset-0 bg-[#29332D]/40 backdrop-blur-xs dark:bg-[#0b0807]/75"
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
              className="relative z-10 flex h-dvh w-[276px] max-w-[84vw] flex-col border-r border-[#E8E8DF] bg-[#F8F8F2] text-[#29332D] shadow-2xl dark:border-[#faf6f1]/12 dark:bg-[#16110e] dark:text-[#faf6f1]"
            >
              <div className="flex h-16 items-center justify-between border-b border-[#E8E8DF] px-4 dark:border-[#faf6f1]/10">
                <Link
                  href="/home"
                  onClick={() => onSetDrawerOpen(false)}
                  className="inline-flex items-center gap-2.5 text-[#29332D] no-underline dark:text-[#faf6f1]"
                >
                  <Image
                    src={ANTLERS_MEDIA.logoSmall}
                    alt="Antlers Logo"
                    width={36}
                    height={36}
                    className="h-9 w-auto object-contain"
                  />
                  <span className="font-[family-name:var(--font-playfair)] text-xl font-bold tracking-[0.14em] text-[#244B38] dark:text-[#f5efe9]">
                    ANTLERS
                  </span>
                </Link>

                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => onSetDrawerOpen(false)}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[#737D74] transition-colors hover:bg-[#E9F1E7] hover:text-[#244B38] dark:text-[#a6988a] dark:hover:bg-[#faf6f1]/10 dark:hover:text-[#faf6f1]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {user?.isAdmin ? (
                <div className="border-b border-[#E8E8DF] px-3 py-3 dark:border-[#faf6f1]/10">
                  <RoleModeSwitcher onSwitch={() => onSetDrawerOpen(false)} />
                </div>
              ) : null}

              <nav
                aria-label="Mobile Navigation"
                className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
              >
                {activeNavGroups.map((group) => (
                  <div key={group.id}>
                    <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#737D74] dark:text-[#a6988a]/80">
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
