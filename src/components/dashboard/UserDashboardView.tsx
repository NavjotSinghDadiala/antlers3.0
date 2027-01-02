"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Compass,
  Gift,
  HandHelping,
  Mail,
  PackageOpen,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { NotificationCenter } from "@/components/dashboard/NotificationCenter";
import { AnimatedCounter } from "@/components/dashboard/editorial/AnimatedCounter";
import { EditorialBotanicalAccent } from "@/components/dashboard/editorial/EditorialBotanicalAccent";
import { EditorialDonutChart } from "@/components/dashboard/editorial/EditorialDonutChart";
import { EditorialProgressRing } from "@/components/dashboard/editorial/EditorialProgressRing";
import { RoleModeSwitcher } from "@/components/shell/RoleModeSwitcher";
import { ItemThumbnail } from "@/components/ui/ItemImagePreview";
import { SignOutButton } from "@/features/authentication/components/SignOutButton";
import type { UserDashboardData } from "@/lib/dashboard/user-dashboard.server";
import { ANTLERS_SIDEBAR_SPRING } from "@/lib/motion/presets";

type UserTab = "overview" | "borrowings" | "listings" | "swaps" | "account";

interface UserDashboardViewProps {
  data: UserDashboardData;
  isAdmin: boolean;
  role: string;
  initialIntent: string | null;
}

const TABS: Array<{ id: UserTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "borrowings", label: "My Borrowings" },
  { id: "listings", label: "Listings & Donations" },
  { id: "swaps", label: "Swap Activity" },
  { id: "account", label: "Account" },
];

const INTENT_TO_TAB: Record<string, UserTab> = {
  borrow: "borrowings",
  lend: "listings",
  swap: "swaps",
  chat: "overview",
  notifications: "overview",
};

function statusBadgeClass(status: string): string {
  const s = status.toUpperCase();
  if (s === "APPROVED" || s === "ACTIVE" || s === "COMPLETED" || s === "RETURNED") {
    return "border-[#BFD0B5] bg-[#EBF2E6] text-[#354B2E] dark:border-[#6D7A56]/40 dark:bg-[#6D7A56]/18 dark:text-[#C8D8B8]";
  }
  if (s === "REJECTED" || s === "BANNED") {
    return "border-[#E5BCB0] bg-[#F9EAE4] text-[#963C27] dark:border-[#A6543A]/45 dark:bg-[#A6543A]/20 dark:text-[#F0B4A4]";
  }
  return "border-[#E3C8A0] bg-[#FBF2E2] text-[#8F5820] dark:border-[#C08045]/45 dark:bg-[#C08045]/18 dark:text-[#ECC086]";
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function UserDashboardView({
  data,
  isAdmin,
  role,
  initialIntent,
}: UserDashboardViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const [activeTab, setActiveTab] = useState<UserTab>(
    (initialIntent && INTENT_TO_TAB[initialIntent]) || "overview"
  );
  const [greeting, setGreeting] = useState("Welcome back");
  const [isCompactViewport, setIsCompactViewport] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setGreeting(getTimeGreeting());
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => setIsCompactViewport(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Sync active tab when navigating between /dashboard?intent=... links from the sidebar
  useEffect(() => {
    if (initialIntent && INTENT_TO_TAB[initialIntent]) {
      setActiveTab(INTENT_TO_TAB[initialIntent]);
    } else if (initialIntent === null) {
      setActiveTab("overview");
    }
  }, [initialIntent]);

  // Subtle parallax on desktop only — disabled on mobile/tablet for smooth touch scrolling
  const disableParallax = Boolean(prefersReducedMotion) || isCompactViewport;
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroBgY = useTransform(
    heroScroll,
    [0, 1],
    disableParallax ? [0, 0] : [0, 28]
  );
  const heroBgScale = useTransform(
    heroScroll,
    [0, 1],
    disableParallax ? [1, 1] : [1, 1.05]
  );

  // Real profile readiness computed strictly from actual Firestore profile fields
  const profileChecks = [
    { label: "Verified Google Account", done: true },
    { label: "Display Name", done: Boolean(data.profile.displayName) },
    { label: "Profile Photo", done: Boolean(data.profile.photoURL) },
    { label: "Contact Number", done: Boolean(data.profile.contactNumber) },
  ];
  const completedCount = profileChecks.filter((c) => c.done).length;
  const completionPct = Math.round((completedCount / profileChecks.length) * 100);

  // Real live operational counts for prominence & visual charts
  const pendingIncoming = data.incomingRequests.filter(
    (r) => r.status.toUpperCase() === "PENDING"
  );
  const unreadNotifications = data.notifications.filter((n) => !n.isRead).length;
  const allOwnedItems = [...data.myListings, ...data.myDonations];
  const approvedOwnedCount = allOwnedItems.filter(
    (i) => i.status.toUpperCase() === "APPROVED"
  ).length;
  const pendingOwnedCount = allOwnedItems.filter(
    (i) => i.status.toUpperCase() === "PENDING"
  ).length;
  const rejectedOwnedCount = allOwnedItems.filter(
    (i) => i.status.toUpperCase() === "REJECTED"
  ).length;

  const firstName = data.profile.displayName.split(" ")[0] || "Member";

  return (
    <div className="antlers-editorial-dashboard min-h-dvh text-[#2B211C] dark:text-[#F2E9DC]">
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-10 lg:pt-8">
        {/* ================================================================
            SCENIC LIVING EDITORIAL WELCOME HERO (References 1 & 3 + Antlers Palette)
           ================================================================ */}
        <motion.section
          ref={heroRef}
          aria-label="Personal Welcome"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[24px] border border-[#DFD2C0] bg-[#F5ECE0] shadow-[0_24px_60px_-22px_rgba(43,33,28,0.22)] dark:border-[#C08045]/25 dark:bg-[#231A15] sm:rounded-[32px]"
        >
          {/* Bespoke hand-painted Antlers community terrace illustration with subtle parallax */}
          <motion.div
            style={{ y: heroBgY, scale: heroBgScale }}
            className="pointer-events-none absolute inset-0 will-change-transform"
          >
            <Image
              src="/assets/dashboard/user-hero-scene.jpg"
              alt="Golden-hour editorial tabletop with vintage 35mm film camera, books, ceramics, and botanical window shadows"
              fill
              priority
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="object-cover object-right opacity-95 dark:opacity-80"
            />
          </motion.div>

          {/* Warm editorial scrim keeping left typography razor-sharp while letting the right Pinterest photography breathe */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#F6EFE4]/88 via-[#F5ECE0]/56 to-transparent dark:from-[#18110E]/92 dark:via-[#1F1713]/72 dark:to-[#18110E]/15"
          />

          <div className="relative z-10 p-5 sm:p-8 lg:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              {/* Left: Avatar + Editorial Serif Greeting + Shortcuts */}
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-3">
                  {data.profile.photoURL && !avatarFailed ? (
                    <Image
                      src={data.profile.photoURL}
                      alt={data.profile.displayName}
                      width={52}
                      height={52}
                      unoptimized
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="h-13 w-13 rounded-2xl border-2 border-[#FBF7F0] object-cover shadow-md dark:border-[#C08045]/45"
                    />
                  ) : (
                    <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#2B211C] font-[family-name:var(--font-playfair)] text-xl font-bold text-[#F2E9DC] shadow-md dark:bg-[#C08045] dark:text-[#15100D]">
                      {firstName.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#C08045]/35 bg-[#FBF7F0]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#8F5820] backdrop-blur-xs dark:border-[#C08045]/45 dark:bg-[#2B211C]/85 dark:text-[#E5AA6B]">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        <span>{isAdmin ? "User Mode (Admin Account)" : role}</span>
                      </span>
                      <span className="break-all text-xs font-medium text-[#5E4D41] dark:text-[#CBBBA8]">
                        {data.profile.email}
                      </span>
                    </div>
                  </div>
                </div>

                <h1 className="mt-4 break-words font-[family-name:var(--font-playfair)] text-2xl font-bold tracking-tight text-[#2B211C] dark:text-[#F2E9DC] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                  {greeting}, {firstName}
                </h1>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5E4D41] dark:text-[#D5C6B5]">
                  Your neighborhood sharing table — track active borrowings,
                  respond to requests, and keep items moving across the community.
                </p>

                {/* Primary Tactile Actions */}
                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <Link
                    href="/items/new"
                    className="antlers-btn-interactive inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#2B211C] px-5 py-2.5 text-xs font-semibold text-[#F2E9DC] shadow-md hover:bg-[#3E2F27] dark:bg-[#C08045] dark:text-[#15100D] dark:hover:bg-[#D69658]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>List an Item</span>
                  </Link>
                  <Link
                    href="/home"
                    className="antlers-btn-outline-interactive inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#D4C3AE] bg-[#FBF7F0]/92 px-5 py-2.5 text-xs font-semibold text-[#2B211C] shadow-xs hover:border-[#C08045] hover:bg-white dark:border-[#F2E9DC]/18 dark:bg-[#2B211C]/85 dark:text-[#F2E9DC] dark:hover:border-[#C08045]"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#C08045]" aria-hidden="true" />
                    <span>Explore Collection</span>
                  </Link>
                  <Link
                    href="/games/mystery-box"
                    className="antlers-btn-outline-interactive inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#D4C3AE] bg-[#FBF7F0]/88 px-4 py-2.5 text-xs font-semibold text-[#5E4D41] hover:border-[#C08045] hover:text-[#2B211C] dark:border-[#F2E9DC]/15 dark:bg-[#2B211C]/75 dark:text-[#D5C6B5] dark:hover:text-[#F2E9DC]"
                  >
                    <Gift className="h-3.5 w-3.5 text-[#C08045]" aria-hidden="true" />
                    <span>Mystery Box</span>
                  </Link>
                </div>
              </div>

              {/* Right: Floating Status Pills + Mode Switcher + Sign Out (Reference 3 inspired) */}
              <div className="flex flex-col items-start gap-3 lg:items-end">
                <div className="flex flex-wrap items-center gap-2">
                  {isAdmin ? <RoleModeSwitcher tone="light" /> : null}
                  <SignOutButton className="border-[#D4C3AE] bg-[#FBF7F0]/92 text-[#2B211C] hover:bg-white dark:border-[#F2E9DC]/15 dark:bg-[#2B211C]/90 dark:text-[#F2E9DC]" />
                </div>

                {/* Live Floating Quick-Status Strip */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C0] bg-[#FBF7F0]/92 px-3.5 py-1.5 text-xs font-semibold text-[#2B211C] shadow-xs backdrop-blur-xs dark:border-[#F2E9DC]/12 dark:bg-[#1F1713]/90 dark:text-[#F2E9DC]">
                    <HandHelping className="h-3.5 w-3.5 text-[#C08045]" aria-hidden="true" />
                    <span>
                      {pendingIncoming.length} pending{" "}
                      {pendingIncoming.length === 1 ? "request" : "requests"}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C0] bg-[#FBF7F0]/92 px-3.5 py-1.5 text-xs font-semibold text-[#2B211C] shadow-xs backdrop-blur-xs dark:border-[#F2E9DC]/12 dark:bg-[#1F1713]/90 dark:text-[#F2E9DC]">
                    <Bell className="h-3.5 w-3.5 text-[#C08045]" aria-hidden="true" />
                    <span>{unreadNotifications} unread</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* ================================================================
            SEGMENTED EDITORIAL TAB BAR (Reference 2 inspired)
           ================================================================ */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <nav
            role="tablist"
            aria-label="User Dashboard Sections"
            className="no-scrollbar inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#DFD2C0] bg-[#FBF7F0] p-1.5 shadow-[0_8px_24px_-12px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713]"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 cursor-pointer rounded-full px-4 py-2.5 min-h-[44px] text-xs font-semibold transition-colors sm:min-h-[40px] sm:py-2 sm:text-sm ${active
                    ? "text-[#F2E9DC] dark:text-[#15100D]"
                    : "text-[#6E5C4F] hover:text-[#2B211C] dark:text-[#CBBBA8] dark:hover:text-[#F2E9DC]"
                    }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="antlers-user-tab"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.1 }
                          : ANTLERS_SIDEBAR_SPRING
                      }
                      className="absolute inset-0 rounded-full bg-[#2B211C] shadow-xs dark:bg-[#C08045]"
                    />
                  ) : null}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <Link
            href="/swap-events"
            className="hidden items-center gap-1.5 text-xs font-semibold text-[#8F5820] hover:underline dark:text-[#E5AA6B] md:inline-flex"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browse Swap Events</span>
          </Link>
        </div>

        {/* Context / Pending Action Banners */}
        {initialIntent ? (
          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-[#DFC49D] bg-[#FBF2E2] px-5 py-3.5 text-sm text-[#78481A] dark:border-[#C08045]/35 dark:bg-[#C08045]/12 dark:text-[#ECC086]">
            <span>
              Resumed workspace for{" "}
              <strong className="capitalize">{initialIntent}</strong>. All
              transactions are revalidated before confirmation.
            </span>
          </div>
        ) : null}

        {pendingIncoming.length > 0 && activeTab === "overview" ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C08045]/45 bg-[#2B211C] px-5 py-4 text-[#F2E9DC] shadow-md dark:bg-[#2A1E17]">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C08045]/25 text-[#E5AA6B]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold">
                  You have {pendingIncoming.length} incoming borrow{" "}
                  {pendingIncoming.length === 1 ? "request" : "requests"} awaiting
                  your response
                </p>
                <p className="text-xs text-[#CBBBA8]">
                  Review and approve or decline directly in the request thread.
                </p>
              </div>
            </div>
            <Link
              href={`/borrows/${pendingIncoming[0].id}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#C08045] px-4 py-2 text-xs font-semibold text-[#15100D] transition-colors hover:bg-[#D69658]"
            >
              <span>Review Request</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {/* ================================================================
            MAIN ASYMMETRIC LIVING EDITORIAL GRID (8 + 4 COLUMNS)
           ================================================================ */}
        <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* LEFT 8 COLUMNS */}
          <div className="space-y-7 lg:col-span-8">
            {activeTab === "overview" ? (
              <>
                {/* 4 Warm-Tinted Personality Metric Cards (Reference 3 inspired in Antlers palette) */}
                <section
                  aria-label="Your Live Counts"
                  className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-4 sm:gap-4"
                >
                  {[
                    {
                      label: "My Borrowings",
                      value: data.myBorrowings.length,
                      tab: "borrowings" as UserTab,
                      icon: PackageOpen,
                      card: "border-[#D4DBC9] bg-[#F2F4EC] hover:border-[#6D7A56] dark:border-[#6D7A56]/30 dark:bg-[#1E221A]",
                      iconBox: "bg-[#E2E8D8] text-[#465736] dark:bg-[#6D7A56]/25 dark:text-[#C8D8B8]",
                      num: "text-[#354629] dark:text-[#D5E3C8]",
                    },
                    {
                      label: "My Listings",
                      value: data.myListings.length,
                      tab: "listings" as UserTab,
                      icon: HandHelping,
                      card: "border-[#E8CFC2] bg-[#FAF0EA] hover:border-[#A6543A] dark:border-[#A6543A]/35 dark:bg-[#251A16]",
                      iconBox: "bg-[#F2DFD4] text-[#9A4930] dark:bg-[#A6543A]/25 dark:text-[#F0B8A4]",
                      num: "text-[#8C3F28] dark:text-[#F5C6B5]",
                    },
                    {
                      label: "My Donations",
                      value: data.myDonations.length,
                      tab: "listings" as UserTab,
                      icon: Gift,
                      card: "border-[#E5D4BD] bg-[#FAF3E8] hover:border-[#C08045] dark:border-[#C08045]/35 dark:bg-[#241B14]",
                      iconBox: "bg-[#F1E2CC] text-[#945D27] dark:bg-[#C08045]/25 dark:text-[#E8B880]",
                      num: "text-[#86511F] dark:text-[#F0C896]",
                    },
                    {
                      label: "Swap Proposals",
                      value: data.mySwapProposals.length,
                      tab: "swaps" as UserTab,
                      icon: RefreshCw,
                      card: "border-[#DFD2C0] bg-[#F7EFE4] hover:border-[#8C6239] dark:border-[#B5895A]/30 dark:bg-[#211915]",
                      iconBox: "bg-[#EBDEC9] text-[#6E4926] dark:bg-[#B5895A]/22 dark:text-[#E2C29B]",
                      num: "text-[#5C3D1F] dark:text-[#EAD0B0]",
                    },
                  ].map((metric, idx) => {
                    const Icon = metric.icon;
                    return (
                      <motion.button
                        key={metric.label}
                        type="button"
                        initial={
                          prefersReducedMotion ? false : { opacity: 0, y: 12 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: idx * 0.05 }}
                        onClick={() => setActiveTab(metric.tab)}
                        className={`group cursor-pointer rounded-[22px] border p-4 text-left shadow-[0_10px_28px_-16px_rgba(43,33,28,0.16)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_rgba(43,33,28,0.22)] active:scale-[0.98] sm:rounded-[24px] sm:p-5 ${metric.card}`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${metric.iconBox}`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <ArrowRight
                            className="h-3.5 w-3.5 text-[#8A7565] opacity-60 transition-all group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-[#CBBBA8] sm:opacity-0"
                            aria-hidden="true"
                          />
                        </div>
                        <p
                          className={`mt-4 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-none ${metric.num}`}
                        >
                          <AnimatedCounter value={metric.value} />
                        </p>
                        <p className="mt-1.5 text-xs font-semibold text-[#5E4D41] dark:text-[#CBBBA8]">
                          {metric.label}
                        </p>
                      </motion.button>
                    );
                  })}
                </section>

                {/* Reference 2 Inspired Dual Editorial Donut Cards (Espresso + Parchment) */}
                <section
                  aria-label="Sharing Activity Overview"
                  className="grid grid-cols-1 gap-5 md:grid-cols-2"
                >
                  <EditorialDonutChart
                    tone="espresso"
                    title="Your Sharing Circle"
                    subtitle="Live distribution across your Antlers activity"
                    centerLabel="total items"
                    segments={[
                      {
                        label: "Borrowings",
                        value: data.myBorrowings.length,
                        color: "#7E9468",
                      },
                      {
                        label: "Lend Listings",
                        value: data.myListings.length,
                        color: "#C08045",
                      },
                      {
                        label: "Donations",
                        value: data.myDonations.length,
                        color: "#D99B66",
                      },
                      {
                        label: "Swap Proposals",
                        value: data.mySwapProposals.length,
                        color: "#B56246",
                      },
                    ]}
                    footerNote={
                      data.incomingRequests.length > 0
                        ? `${data.incomingRequests.length} incoming lend request${data.incomingRequests.length === 1 ? "" : "s"} linked to your listings.`
                        : "List an item or borrow from Discover to grow your circle."
                    }
                  />

                  <EditorialDonutChart
                    tone="parchment"
                    title="Listing Moderation Status"
                    subtitle="Real-time status of your shared listings & donations"
                    centerLabel="published"
                    segments={[
                      {
                        label: "Approved & Live",
                        value: approvedOwnedCount,
                        color: "#6D7A56",
                      },
                      {
                        label: "Pending Review",
                        value: pendingOwnedCount,
                        color: "#C08045",
                      },
                      {
                        label: "Needs Revision",
                        value: rejectedOwnedCount,
                        color: "#A6543A",
                      },
                    ]}
                    footerNote="All counts reflect live Firestore records for your account."
                  />
                </section>

                {/* Incoming Lend Requests (Real Data) */}
                <section className="relative overflow-hidden rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] sm:p-7">
                  <EditorialBotanicalAccent className="absolute -right-6 -top-4 h-28 w-44 opacity-45 dark:opacity-25" />

                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C08045]">
                        Lender Queue
                      </p>
                      <h3 className="mt-0.5 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                        Incoming Lend Requests
                      </h3>
                    </div>
                    <span className="rounded-full border border-[#DFD2C0] bg-[#F2E9DC] px-3 py-1 text-xs font-semibold text-[#5E4D41] dark:border-[#F2E9DC]/12 dark:bg-[#2B211C] dark:text-[#CBBBA8]">
                      {data.incomingRequests.length} total
                    </span>
                  </div>

                  {data.incomingRequests.length > 0 ? (
                    <div className="relative z-10 mt-5 space-y-2.5">
                      {data.incomingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6D9C7] bg-white/80 px-4 py-3.5 transition-all hover:-translate-y-0.5 hover:border-[#C08045]/60 hover:bg-white dark:border-[#F2E9DC]/10 dark:bg-[#261D18]/80 dark:hover:border-[#C08045]/50 dark:hover:bg-[#2E241E]"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <ItemThumbnail
                              src={req.itemImageUrl}
                              alt={req.itemName}
                              size="sm"
                            />
                            <Link
                              href={`/borrows/${req.id}`}
                              className="min-w-0 flex-1 no-underline"
                            >
                              <p className="truncate text-sm font-semibold text-[#2B211C] group-hover:text-[#A6543A] dark:text-[#F2E9DC] dark:group-hover:text-[#E5AA6B]">
                                {req.itemName}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                                {req.message || "Borrow request"}
                              </p>
                            </Link>
                          </div>
                          <Link
                            href={`/borrows/${req.id}`}
                            className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold no-underline ${statusBadgeClass(req.status)}`}
                          >
                            {req.status}
                          </Link>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="relative z-10 mt-5 rounded-2xl border border-dashed border-[#D6C5B0] bg-[#F5EDE1]/70 p-7 text-center dark:border-[#F2E9DC]/15 dark:bg-[#261D18]/60">
                      <HandHelping
                        className="mx-auto h-7 w-7 text-[#A68C75]"
                        aria-hidden="true"
                      />
                      <p className="mt-2.5 text-sm font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                        No incoming borrow requests yet
                      </p>
                      <p className="mx-auto mt-1 max-w-sm text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                        When members request to borrow items you list, they will
                        appear here for your approval.
                      </p>
                    </div>
                  )}
                </section>
              </>
            ) : null}

            {activeTab === "borrowings" ? (
              <motion.section
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] sm:p-7"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C08045]">
                  Borrower Timeline
                </p>
                <h2 className="mt-1 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                  My Borrowings
                </h2>
                <p className="mt-1 text-sm text-[#6E5C4F] dark:text-[#CBBBA8]">
                  Active requests, approved pickups, and completed returns.
                </p>

                {data.myBorrowings.length > 0 ? (
                  <div className="mt-5 space-y-3">
                    {data.myBorrowings.map((b) => (
                      <div
                        key={b.id}
                        className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6D9C7] bg-white/85 px-4 py-4 transition-all hover:-translate-y-0.5 hover:border-[#C08045]/60 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                          <ItemThumbnail
                            src={b.itemImageUrl}
                            alt={b.itemName}
                            size="md"
                          />
                          <Link
                            href={`/borrows/${b.id}`}
                            className="min-w-0 flex-1 no-underline"
                          >
                            <p className="truncate text-sm font-semibold text-[#2B211C] group-hover:text-[#A6543A] dark:text-[#F2E9DC] dark:group-hover:text-[#E5AA6B]">
                              {b.itemName}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                              {b.pickupLocation || "Open conversation & handover status"}
                            </p>
                          </Link>
                        </div>
                        <Link
                          href={`/borrows/${b.id}`}
                          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold no-underline ${statusBadgeClass(b.status)}`}
                        >
                          {b.status}
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-2xl border border-dashed border-[#D6C5B0] bg-[#F5EDE1]/70 p-8 text-center dark:border-[#F2E9DC]/15 dark:bg-[#261D18]/60">
                    <PackageOpen
                      className="mx-auto h-8 w-8 text-[#A68C75]"
                      aria-hidden="true"
                    />
                    <h3 className="mt-3 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                      No Borrowings Yet
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6E5C4F] dark:text-[#CBBBA8]">
                      You have not borrowed any items yet. Browse the community
                      collection to see what members are sharing.
                    </p>
                    <Link
                      href="/home"
                      className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#2B211C] px-5 py-2.5 text-xs font-semibold text-[#F2E9DC] transition-colors hover:bg-[#3E2F27] dark:bg-[#C08045] dark:text-[#15100D]"
                    >
                      <span>Browse Discover</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </motion.section>
            ) : null}

            {activeTab === "listings" ? (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                <section className="rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C08045]">
                        Shared Inventory
                      </p>
                      <h2 className="mt-1 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                        My Lend Listings
                      </h2>
                      <p className="mt-1 text-sm text-[#6E5C4F] dark:text-[#CBBBA8]">
                        Items you have shared for community borrowing.
                      </p>
                    </div>
                    <Link
                      href="/items/new"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#2B211C] px-4 py-2.5 text-xs font-semibold text-[#F2E9DC] transition-all hover:bg-[#3E2F27] active:scale-[0.98] dark:bg-[#C08045] dark:text-[#15100D]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>List New Item</span>
                    </Link>
                  </div>

                  {data.myListings.length > 0 ? (
                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {data.myListings.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-2xl border border-[#E6D9C7] bg-white/85 p-4 transition-all hover:-translate-y-0.5 hover:border-[#C08045]/55 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]"
                        >
                          <div className="flex items-start gap-3">
                            <ItemThumbnail
                              src={item.imageUrl}
                              alt={item.name}
                              size="md"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <Link
                                  href={`/items/${item.id}`}
                                  className="min-w-0 break-words font-semibold text-[#2B211C] no-underline hover:text-[#C08045] dark:text-[#F2E9DC]"
                                >
                                  {item.name}
                                </Link>
                                <span
                                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(item.status)}`}
                                >
                                  {item.status}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                                {item.location} · {item.category.replace(/_/g, " ")}
                              </p>
                            </div>
                          </div>
                          {item.status === "REJECTED" && item.rejectionReason ? (
                            <p className="mt-2 rounded-xl bg-[#F9EAE4] px-3 py-2 text-xs text-[#963C27] dark:bg-[#A6543A]/20 dark:text-[#F0B4A4]">
                              Reason: {item.rejectionReason}
                            </p>
                          ) : null}
                          <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs font-semibold">
                            <Link
                              href={`/items/${item.id}`}
                              className="inline-flex min-h-[40px] items-center rounded-full border border-[#DFD2C0] bg-[#FBF7F0] px-3.5 py-1.5 text-[#2B211C] no-underline hover:border-[#C08045] hover:text-[#C08045] dark:border-[#F2E9DC]/15 dark:bg-[#1F1713] dark:text-[#F2E9DC]"
                            >
                              View
                            </Link>
                            <Link
                              href={`/items/${item.id}/edit`}
                              className="inline-flex min-h-[40px] items-center rounded-full border border-[#E5D4BD] bg-[#FAF3E8] px-3.5 py-1.5 text-[#945D27] no-underline hover:border-[#C08045] dark:border-[#C08045]/35 dark:bg-[#C08045]/15 dark:text-[#E5AA6B]"
                            >
                              Edit Listing
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-6 rounded-2xl border border-dashed border-[#D6C5B0] bg-[#F5EDE1]/70 p-8 text-center dark:border-[#F2E9DC]/15 dark:bg-[#261D18]/60">
                      <HandHelping
                        className="mx-auto h-8 w-8 text-[#A68C75]"
                        aria-hidden="true"
                      />
                      <h3 className="mt-3 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                        No Lend Listings Published
                      </h3>
                      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6E5C4F] dark:text-[#CBBBA8]">
                        Share an item with photographs and details to submit it
                        for community moderation.
                      </p>
                      <Link
                        href="/items/new"
                        className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#2B211C] px-5 py-2.5 text-xs font-semibold text-[#F2E9DC] hover:bg-[#3E2F27] dark:bg-[#C08045] dark:text-[#15100D]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>List Your First Item</span>
                      </Link>
                    </div>
                  )}
                </section>

                <section className="rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] sm:p-7">
                  <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                    My Donations
                  </h2>
                  {data.myDonations.length > 0 ? (
                    <div className="mt-4 space-y-2.5">
                      {data.myDonations.map((d) => (
                        <div
                          key={d.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6D9C7] bg-white/85 px-4 py-3.5 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <ItemThumbnail
                              src={d.imageUrl}
                              alt={d.name}
                              size="sm"
                            />
                            <Link
                              href={`/items/${d.id}`}
                              className="min-w-0 truncate text-sm font-semibold text-[#2B211C] no-underline hover:text-[#C08045] dark:text-[#F2E9DC]"
                            >
                              {d.name}
                            </Link>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(d.status)}`}
                          >
                            {d.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-[#D6C5B0] bg-[#F5EDE1]/70 p-5 text-sm text-[#6E5C4F] dark:border-[#F2E9DC]/15 dark:bg-[#261D18]/60 dark:text-[#CBBBA8]">
                      <Gift className="h-5 w-5 shrink-0 text-[#C08045]" aria-hidden="true" />
                      <span>
                        No donated items recorded yet. Donations you publish
                        will appear here with their moderation status.
                      </span>
                    </div>
                  )}
                </section>
              </motion.div>
            ) : null}

            {activeTab === "swaps" ? (
              <motion.section
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] sm:p-7"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C08045]">
                  Community Exchanges
                </p>
                <h2 className="mt-1 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                  My Swap Proposals
                </h2>
                <p className="mt-1 text-sm text-[#6E5C4F] dark:text-[#CBBBA8]">
                  Incoming and outgoing item-to-item swap proposals and private
                  exchange threads.
                </p>

                {data.mySwapProposals.length > 0 ? (
                  <div className="mt-5 space-y-3">
                    {data.mySwapProposals.map((sp) => (
                      <div
                        key={sp.id}
                        className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6D9C7] bg-white/85 px-4 py-4 transition-all hover:-translate-y-0.5 hover:border-[#C08045]/60 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="flex shrink-0 items-center -space-x-2">
                            <ItemThumbnail
                              src={sp.offeredItemImage}
                              alt={sp.offeredItemName}
                              size="sm"
                              className="ring-2 ring-white dark:ring-[#261D18]"
                            />
                            <ItemThumbnail
                              src={sp.targetItemImage}
                              alt={sp.targetItemName}
                              size="sm"
                              className="ring-2 ring-white dark:ring-[#261D18]"
                            />
                          </div>
                          <Link
                            href={`/swaps/${sp.id}`}
                            className="min-w-0 flex-1 no-underline"
                          >
                            <p className="truncate text-sm font-semibold text-[#2B211C] group-hover:text-[#A6543A] dark:text-[#F2E9DC] dark:group-hover:text-[#E5AA6B]">
                              {sp.offeredItemName} ↔ {sp.targetItemName}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                              {sp.direction === "incoming"
                                ? `Proposed by ${sp.counterpartyName}`
                                : `Sent to ${sp.counterpartyName}`}
                            </p>
                          </Link>
                        </div>
                        <Link
                          href={`/swaps/${sp.id}`}
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold no-underline ${statusBadgeClass(sp.status)}`}
                        >
                          {sp.status}
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-2xl border border-dashed border-[#D6C5B0] bg-[#F5EDE1]/70 p-8 text-center dark:border-[#F2E9DC]/15 dark:bg-[#261D18]/60">
                    <RefreshCw
                      className="mx-auto h-8 w-8 text-[#A68C75]"
                      aria-hidden="true"
                    />
                    <h3 className="mt-3 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                      No Swap Proposals Yet
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6E5C4F] dark:text-[#CBBBA8]">
                      Open any approved item on Discover to propose an
                      item-to-item swap, or join a scheduled Swap Event.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                      <Link
                        href="/home"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#2B211C] px-5 py-2.5 text-xs font-semibold text-[#F2E9DC] hover:bg-[#3E2F27] dark:bg-[#C08045] dark:text-[#15100D]"
                      >
                        <span>Browse Discover</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/swap-events"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D6C5B0] bg-white px-5 py-2.5 text-xs font-semibold text-[#2B211C] hover:border-[#C08045] dark:border-[#F2E9DC]/15 dark:bg-[#2B211C] dark:text-[#F2E9DC]"
                      >
                        <span>Swap Events</span>
                      </Link>
                    </div>
                  </div>
                )}
              </motion.section>
            ) : null}

            {activeTab === "account" ? (
              <motion.section
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] sm:p-7"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C08045]">
                  Identity &amp; Access
                </p>
                <h2 className="mt-1 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                  Account &amp; Security
                </h2>
                <p className="mt-1 text-sm text-[#6E5C4F] dark:text-[#CBBBA8]">
                  Managed securely via Firebase Google Sign-In and HTTP-only
                  server sessions.
                </p>

                <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#E6D9C7] bg-white/85 p-4 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]">
                    <dt className="text-xs font-medium text-[#6E5C4F] dark:text-[#CBBBA8]">
                      Display Name
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                      {data.profile.displayName}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-[#E6D9C7] bg-white/85 p-4 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]">
                    <dt className="text-xs font-medium text-[#6E5C4F] dark:text-[#CBBBA8]">
                      Verified Google Email
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                      <Mail className="h-3.5 w-3.5 text-[#C08045]" aria-hidden="true" />
                      <span className="truncate">{data.profile.email}</span>
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-[#E6D9C7] bg-white/85 p-4 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]">
                    <dt className="text-xs font-medium text-[#6E5C4F] dark:text-[#CBBBA8]">
                      Access Level
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-[#8F5820] dark:text-[#E5AA6B]">
                      {isAdmin ? "Administrator (User & Admin Modes)" : role}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-[#E6D9C7] bg-white/85 p-4 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]">
                    <dt className="text-xs font-medium text-[#6E5C4F] dark:text-[#CBBBA8]">
                      Contact Number
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                      {data.profile.contactNumber || "Not added yet"}
                    </dd>
                  </div>
                </dl>
              </motion.section>
            ) : null}
          </div>

          {/* RIGHT 4 COLUMNS: Curated Editorial Companion Rail */}
          <aside className="space-y-6 lg:col-span-4">
            {/* Profile Readiness Card with Animated Progress Ring (Reference 2 inspired) */}
            <div className="rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F2E9DC] text-[#C08045] dark:bg-[#C08045]/15 dark:text-[#E5AA6B]">
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>Profile Readiness</span>
                </h3>
              </div>

              <div className="mt-5 flex flex-col items-center gap-4 min-[400px]:flex-row min-[400px]:items-center min-[400px]:gap-5">
                <EditorialProgressRing
                  percentage={completionPct}
                  label="Complete"
                  color="#C08045"
                  size={84}
                />
                <ul className="min-w-0 flex-1 space-y-2">
                  {profileChecks.map((check) => (
                    <li
                      key={check.label}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-[#5E4D41] dark:text-[#CBBBA8]">
                        {check.label}
                      </span>
                      <span
                        className={
                          check.done
                            ? "inline-flex shrink-0 items-center gap-1 font-semibold text-[#465736] dark:text-[#C8D8B8]"
                            : "shrink-0 font-medium text-[#8A7565]"
                        }
                      >
                        {check.done ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Done
                          </>
                        ) : (
                          "Optional"
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Upcoming Swap Events (Real Firestore Data) */}
            <div className="rounded-[28px] border border-[#E5D4BD] bg-[#FAF3E8] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#C08045]/25 dark:bg-[#231A14]">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F1E2CC] text-[#945D27] dark:bg-[#C08045]/20 dark:text-[#E5AA6B]">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>Swap Events</span>
                </h3>
                <Link
                  href="/swap-events"
                  className="text-xs font-semibold text-[#C08045] hover:underline dark:text-[#E5AA6B]"
                >
                  View all
                </Link>
              </div>

              {data.upcomingSwapEvents.length > 0 ? (
                <ul className="mt-4 space-y-3">
                  {data.upcomingSwapEvents.slice(0, 3).map((ev) => (
                    <li
                      key={ev.id}
                      className="rounded-2xl border border-[#E6D6BE] bg-[#FBF7F0] p-3.5 dark:border-[#F2E9DC]/10 dark:bg-[#1B1410]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                          {ev.name}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(ev.status)}`}
                        >
                          {ev.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      {ev.scheduledDay ? (
                        <p className="mt-1 text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                          {ev.scheduledDay}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs leading-relaxed text-[#6E5C4F] dark:text-[#CBBBA8]">
                  No active Swap Events scheduled yet. Live events will appear
                  here automatically once announced.
                </p>
              )}
            </div>

            {/* Interactive Notification Centre */}
            <NotificationCenter initialNotifications={data.notifications} />
          </aside>
        </div>
      </div>
    </div>
  );
}
