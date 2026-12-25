"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Compass,
  Handshake,
  Home,
  LayoutDashboard,
  Lock,
  Menu,
  MessageSquareText,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Repeat2,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { GoogleSignInButton } from "@/features/authentication/components/GoogleSignInButton";
import { SignOutButton } from "@/features/authentication/components/SignOutButton";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  requiresAuth?: boolean;
}

const publicNavItems: NavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "What We Offer", href: "/#pillars", icon: Sparkles },
  { label: "How It Works", href: "/#how-it-works", icon: Compass },
  { label: "Swap Game", href: "/#swap-game", icon: Repeat2 },
  { label: "Community", href: "/#community", icon: Users },
];

const workspaceNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, requiresAuth: true },
  { label: "Borrow Items", href: "/dashboard?intent=borrow", icon: Handshake, requiresAuth: true },
  { label: "Lend an Item", href: "/dashboard?intent=lend", icon: PackagePlus, requiresAuth: true },
  { label: "My Swaps", href: "/dashboard?intent=swap", icon: Repeat2, requiresAuth: true },
  { label: "Messages", href: "/dashboard?intent=chat", icon: MessageSquareText, requiresAuth: true },
  { label: "Notifications", href: "/dashboard?intent=notifications", icon: Bell, requiresAuth: true },
];

function SidebarContent({
  collapsed,
  onToggleCollapse,
  onNavigate,
  isMobile = false,
}: {
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  isMobile?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, triggerGoogleSignIn } = useAuth();

  async function handleProtectedClick(href: string) {
    onNavigate?.();
    if (isAuthenticated) {
      router.push(href);
      return;
    }
    await triggerGoogleSignIn(href);
  }

  return (
    <div className="flex h-full flex-col justify-between bg-[#0d1311] text-[#f5f3ee]">
      {/* Top: Brand & Collapse Trigger */}
      <div>
        <div
          className={`flex items-center border-b border-white/[0.07] px-4 py-4 ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          <Link
            href="/"
            onClick={onNavigate}
            className="group inline-flex items-center gap-3 overflow-hidden focus-visible:outline-none"
          >
            <img
              src="/branding/Antlers_logo.png"
              alt="Antlers Logo"
              className="h-9 w-9 shrink-0 object-contain transition-transform duration-300 group-hover:scale-105"
            />
            {!collapsed ? (
              <span className="flex flex-col truncate">
                <span className="font-[family-name:var(--font-jakarta)] text-sm font-bold tracking-[0.18em] text-[#f5f3ee]">
                  ANTLERS
                </span>
                <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#a3b0aa]">
                  Community Sharing
                </span>
              </span>
            ) : null}
          </Link>

          {!isMobile && onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#a3b0aa] transition hover:bg-white/[0.06] hover:text-[#f5f3ee] ${
                collapsed ? "mt-2" : ""
              }`}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          ) : null}
        </div>

        {/* Navigation Sections */}
        <nav
          aria-label="Sidebar Navigation"
          className="space-y-6 overflow-y-auto px-3 py-5"
        >
          {/* Public Explore Section */}
          <div>
            {!collapsed ? (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6f7e77]">
                Explore
              </p>
            ) : null}
            <ul className="space-y-1">
              {publicNavItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/" ? pathname === "/" : pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                        collapsed ? "justify-center" : ""
                      } ${
                        isActive
                          ? "bg-white/[0.08] text-[#f5f3ee]"
                          : "text-[#a3b0aa] hover:bg-white/[0.04] hover:text-[#f5f3ee]"
                      }`}
                    >
                      {isActive ? (
                        <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-[#d99b52]" />
                      ) : null}
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? "text-[#d99b52]"
                            : "text-[#a3b0aa] group-hover:text-[#f5f3ee]"
                        }`}
                      />
                      {!collapsed ? (
                        <span className="truncate">{item.label}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Account-Dependent Activity Section (Locked for guests) */}
          <div>
            {!collapsed ? (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6f7e77]">
                Your Antlers
              </p>
            ) : null}
            <ul className="space-y-1">
              {workspaceNavItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/dashboard" && pathname === "/dashboard";
                return (
                  <li key={item.href}>
                    <button
                      type="button"
                      onClick={() => void handleProtectedClick(item.href)}
                      title={
                        collapsed
                          ? `${item.label}${!isAuthenticated ? " (Sign in required)" : ""}`
                          : undefined
                      }
                      className={`group relative flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all ${
                        collapsed ? "justify-center" : ""
                      } ${
                        isActive
                          ? "bg-white/[0.08] text-[#f5f3ee]"
                          : "text-[#a3b0aa] hover:bg-white/[0.04] hover:text-[#f5f3ee]"
                      }`}
                    >
                      {isActive ? (
                        <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-[#d99b52]" />
                      ) : null}
                      <span className="flex items-center gap-3 truncate">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive
                              ? "text-[#d99b52]"
                              : "text-[#a3b0aa] group-hover:text-[#f5f3ee]"
                          }`}
                        />
                        {!collapsed ? (
                          <span className="truncate">{item.label}</span>
                        ) : null}
                      </span>

                      {!collapsed && !isAuthenticated ? (
                        <Lock
                          className="h-3.5 w-3.5 shrink-0 text-[#6f7e77] transition group-hover:text-[#d99b52]"
                          aria-label="Sign in required"
                        />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      </div>

      {/* Bottom: Single Primary Auth Entry Point OR Authenticated Account Card */}
      <div className="border-t border-white/[0.07] p-3">
        {isAuthenticated && user ? (
          <div
            className={`flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 ${
              collapsed ? "items-center" : ""
            }`}
          >
            <Link
              href="/dashboard"
              onClick={onNavigate}
              className={`flex items-center gap-3 overflow-hidden ${
                collapsed ? "justify-center" : ""
              }`}
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  className="h-9 w-9 shrink-0 rounded-full border border-white/15 object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-xs font-bold text-[#d99b52]">
                  {user.displayName.charAt(0).toUpperCase()}
                </div>
              )}

              {!collapsed ? (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#f5f3ee]">
                    {user.displayName}
                  </p>
                  <p className="truncate text-[11px] text-[#a3b0aa]">
                    {user.email}
                  </p>
                </div>
              ) : null}
            </Link>

            <SignOutButton compact={collapsed} className={collapsed ? "" : "w-full"} />
          </div>
        ) : (
          <div className={collapsed ? "flex justify-center" : ""}>
            <GoogleSignInButton
              redirectTo="/dashboard"
              variant="primary"
              compact={collapsed}
              className={collapsed ? "" : "w-full"}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      {/* Mobile floating menu trigger */}
      <div className="fixed left-4 top-4 z-50 md:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          className="glass-panel inline-flex h-11 items-center gap-2.5 rounded-full px-4 text-sm font-semibold text-[#f5f3ee] shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
        >
          <Menu className="h-4 w-4 text-[#d99b52]" />
          <span className="font-[family-name:var(--font-jakarta)] text-xs tracking-[0.16em]">
            ANTLERS
          </span>
        </button>
      </div>

      {/* Desktop persistent collapsible sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 78 : 264 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 hidden h-screen shrink-0 border-r border-white/[0.07] md:block"
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />
      </motion.aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-full w-72 max-w-[85vw] border-r border-white/[0.08] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="absolute right-3 top-3.5 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-[#f5f3ee]"
              >
                <X className="h-4 w-4" />
              </button>

              <SidebarContent
                collapsed={false}
                isMobile
                onNavigate={() => setMobileOpen(false)}
              />
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
