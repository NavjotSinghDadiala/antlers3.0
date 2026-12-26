"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  Gamepad2,
  Gift,
  HandHelping,
  Mail,
  PackageOpen,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { NotificationCenter } from "@/components/dashboard/NotificationCenter";
import { RoleModeSwitcher } from "@/components/shell/RoleModeSwitcher";
import { SignOutButton } from "@/features/authentication/components/SignOutButton";
import type { UserDashboardData } from "@/lib/dashboard/user-dashboard.server";
import { ANTLERS_SIDEBAR_SPRING } from "@/lib/motion/presets";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";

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
    return "bg-[#e7f0ea] text-[#264734] border-[#c4d9cb]";
  }
  if (s === "REJECTED" || s === "BANNED") {
    return "bg-[#fbeee9] text-[#9b3d2a] border-[#efc9bd]";
  }
  return "bg-[#fcf3e6] text-[#8f5b20] border-[#edd3ad]";
}

export function UserDashboardView({
  data,
  isAdmin,
  role,
  initialIntent,
}: UserDashboardViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<UserTab>(
    (initialIntent && INTENT_TO_TAB[initialIntent]) || "overview"
  );

  // Sync active tab when navigating between /dashboard?intent=... links from the sidebar
  useEffect(() => {
    if (initialIntent && INTENT_TO_TAB[initialIntent]) {
      setActiveTab(INTENT_TO_TAB[initialIntent]);
    } else if (initialIntent === null) {
      setActiveTab("overview");
    }
  }, [initialIntent]);

  // Real profile readiness computed strictly from actual Firestore profile fields
  const profileChecks = [
    { label: "Verified Google Account", done: true },
    { label: "Display Name", done: Boolean(data.profile.displayName) },
    { label: "Profile Photo", done: Boolean(data.profile.photoURL) },
    { label: "Contact Number", done: Boolean(data.profile.contactNumber) },
  ];
  const completedCount = profileChecks.filter((c) => c.done).length;
  const completionPct = Math.round((completedCount / profileChecks.length) * 100);

  return (
    <div className="antlers-workspace min-h-dvh text-[#29332D] dark:text-[#faf6f1]">
      {/* Editorial Top Header Band */}
      <header className="border-b border-[#e5dfd4] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              {data.profile.photoURL ? (
                <Image
                  src={data.profile.photoURL}
                  alt={data.profile.displayName}
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-2xl border border-[#dfd8cc] object-cover shadow-xs"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#24382c] font-[family-name:var(--font-playfair)] text-xl font-bold text-[#f8f6f2]">
                  {data.profile.displayName.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#c4d9cb] bg-[#e7f0ea] px-2.5 py-0.5 text-[11px] font-semibold text-[#264734]">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    <span>{isAdmin ? "User Mode (Admin Account)" : role}</span>
                  </span>
                  <span className="break-all text-xs text-[#636059]">
                    {data.profile.email}
                  </span>
                </div>
                <h1 className="mt-1 font-[family-name:var(--font-playfair)] text-2xl font-bold tracking-tight text-[#1a1d1a] sm:text-3xl">
                  Welcome back, {data.profile.displayName.split(" ")[0]}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isAdmin ? <RoleModeSwitcher tone="light" /> : null}
              <Link
                href="/home"
                className="inline-flex items-center gap-2 rounded-full bg-[#1a1d1a] px-4 py-2 text-xs font-semibold text-[#f8f6f2] transition-colors hover:bg-[#2f523e]"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Explore Collection</span>
              </Link>
              <SignOutButton className="border-[#dfd8cc] bg-[#f7f4ef] text-[#1a1d1a] hover:bg-[#efebe3]" />
            </div>
          </div>

          {/* Editorial Tab Strip */}
          <nav
            role="tablist"
            aria-label="User Dashboard Sections"
            className="no-scrollbar mt-7 flex gap-1 overflow-x-auto border-t border-[#efeae1] pt-3"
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
                  className={`relative shrink-0 cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "text-[#1a1d1a]"
                      : "text-[#636059] hover:bg-[#f7f4ef] hover:text-[#1a1d1a]"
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
                      className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[#2f523e]"
                    />
                  ) : null}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Asymmetric Editorial Layout */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
        {initialIntent ? (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-[#e3d2b8] bg-[#fcf6ec] px-5 py-3.5 text-sm text-[#6d481d]">
            <span>
              Resumed workspace for{" "}
              <strong className="capitalize">{initialIntent}</strong>. All
              transactions are revalidated before confirmation.
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT 8 COLUMNS: Primary Editorial Workspace */}
          <div className="space-y-8 lg:col-span-8">
            {activeTab === "overview" ? (
              <>
                {/* Editorial Quick-Discovery Banner */}
                <section className="overflow-hidden rounded-2xl border border-[#F0CBBF] bg-white shadow-xs dark:border-[#faf6f1]/12">
                  <div className="grid grid-cols-1 md:grid-cols-12">
                    <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B85D42] dark:text-[#ecc086]">
                          Personal Workspace
                        </p>
                        <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#1a1d1a]">
                          Your Community Sharing Hub
                        </h2>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#5d615c]">
                          Track your borrowings, manage items you lend or
                          donate, and follow scheduled Swap Events—all backed by
                          live Firestore records.
                        </p>
                      </div>

                      <div className="mt-6 flex flex-wrap gap-2.5">
                        <Link
                          href="/items/new"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#B85D42] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#9F4C34] dark:bg-[#2f523e] dark:hover:bg-[#243f30]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>List an Item</span>
                        </Link>
                        <Link
                          href="/home"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE2E5] bg-[#ECF5F6] px-4 py-2 text-xs font-semibold text-[#356F76] transition-colors hover:border-[#8EBBC0] hover:bg-white"
                        >
                          <PackageOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Browse Items</span>
                        </Link>
                        <Link
                          href="/swap-events"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE0B6] bg-[#FBF5E4] px-4 py-2 text-xs font-semibold text-[#916D1F] transition-colors hover:border-[#D8B45C] hover:bg-white"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Swap Events</span>
                        </Link>
                        <Link
                          href="/games"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD3EE] bg-[#F3EFF9] px-4 py-2 text-xs font-semibold text-[#6B558E] transition-colors hover:border-[#B8A8D2] hover:bg-white"
                        >
                          <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Games Center</span>
                        </Link>
                      </div>
                    </div>

                    <div className="relative min-h-[200px] md:col-span-5">
                      <Image
                        src={ANTLERS_MEDIA.editorialCommunityTable}
                        alt="Antlers community sharing"
                        fill
                        sizes="(min-width: 768px) 320px, 100vw"
                        className="object-cover object-center dark:hidden"
                      />
                      <Image
                        src={ANTLERS_MEDIA.antlers3}
                        alt="Antlers community sharing"
                        fill
                        sizes="(min-width: 768px) 320px, 100vw"
                        className="hidden object-cover object-center dark:block"
                      />
                    </div>
                  </div>
                </section>

                {/* Live Activity Summary Strip — Multi-Pastel Groupings (Real Firestore Counts Only) */}
                <section
                  aria-label="Your Live Counts"
                  className="grid grid-cols-2 gap-4 sm:grid-cols-4"
                >
                  {[
                    {
                      label: "My Borrowings",
                      value: data.myBorrowings.length,
                      tab: "borrowings" as UserTab,
                      tint: "border-[#D4DFCC] bg-[#EFF4EB] hover:border-[#87977A]",
                      num: "text-[#435739]",
                    },
                    {
                      label: "My Listings",
                      value: data.myListings.length,
                      tab: "listings" as UserTab,
                      tint: "border-[#F0CBBF] bg-[#FCEEE9] hover:border-[#D47D61]",
                      num: "text-[#B85D42]",
                    },
                    {
                      label: "My Donations",
                      value: data.myDonations.length,
                      tab: "listings" as UserTab,
                      tint: "border-[#EDD1D2] bg-[#FAF0F0] hover:border-[#D9A7A8]",
                      num: "text-[#9C5B60]",
                    },
                    {
                      label: "Swap Proposals",
                      value: data.mySwapProposals.length,
                      tab: "swaps" as UserTab,
                      tint: "border-[#EFE0B6] bg-[#FBF5E4] hover:border-[#D8B45C]",
                      num: "text-[#916D1F]",
                    },
                  ].map((metric) => (
                    <button
                      key={metric.label}
                      type="button"
                      onClick={() => setActiveTab(metric.tab)}
                      className={`cursor-pointer rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-sm ${metric.tint}`}
                    >
                      <p className={`font-[family-name:var(--font-playfair)] text-3xl font-bold ${metric.num}`}>
                        {metric.value}
                      </p>
                      <p className="mt-1 text-xs font-medium text-[#5d615c]">
                        {metric.label}
                      </p>
                    </button>
                  ))}
                </section>

                {/* Incoming Lend Requests (Real Data) */}
                <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#1a1d1a]">
                      Incoming Lend Requests
                    </h3>
                    <span className="text-xs font-medium text-[#5d615c]">
                      {data.incomingRequests.length} total
                    </span>
                  </div>

                  {data.incomingRequests.length > 0 ? (
                    <div className="mt-4 divide-y divide-[#efeae1]">
                      {data.incomingRequests.map((req) => (
                        <Link
                          key={req.id}
                          href={`/borrows/${req.id}`}
                          className="flex flex-wrap items-center justify-between gap-3 py-3.5 no-underline hover:bg-[#faf8f4]"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#1a1d1a]">
                              {req.itemName}
                            </p>
                            <p className="text-xs text-[#5d615c]">
                              {req.message || "Borrow request"}
                            </p>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(req.status)}`}
                          >
                            {req.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-dashed border-[#dfd8cc] bg-[#f9f7f3] p-6 text-center">
                      <HandHelping
                        className="mx-auto h-6 w-6 text-[#8a867e]"
                        aria-hidden="true"
                      />
                      <p className="mt-2 text-sm font-medium text-[#1a1d1a]">
                        No incoming borrow requests yet
                      </p>
                      <p className="mt-1 text-xs text-[#5d615c]">
                        When members request to borrow items you list, they will
                        appear here for your approval.
                      </p>
                    </div>
                  )}
                </section>
              </>
            ) : null}

            {activeTab === "borrowings" ? (
              <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs sm:p-7">
                <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#1a1d1a]">
                  My Borrowings
                </h2>
                <p className="mt-1 text-sm text-[#5d615c]">
                  Active requests, approved pickups, and completed returns.
                </p>

                {data.myBorrowings.length > 0 ? (
                  <div className="mt-5 divide-y divide-[#efeae1]">
                    {data.myBorrowings.map((b) => (
                      <Link
                        key={b.id}
                        href={`/borrows/${b.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 py-4 no-underline hover:bg-[#faf8f4]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1a1d1a]">
                            {b.itemName}
                          </p>
                          <p className="text-xs text-[#5d615c]">
                            {b.pickupLocation || "Open conversation & handover status"}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusBadgeClass(b.status)}`}
                        >
                          {b.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-2xl border border-dashed border-[#dfd8cc] bg-[#f9f7f3] p-8 text-center">
                    <PackageOpen
                      className="mx-auto h-8 w-8 text-[#8a867e]"
                      aria-hidden="true"
                    />
                    <h3 className="mt-3 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#1a1d1a]">
                      No Borrowings Yet
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5d615c]">
                      You have not borrowed any items yet. Browse the community
                      collection to see what members are sharing.
                    </p>
                    <Link
                      href="/home"
                      className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#2f523e] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#243f30]"
                    >
                      <span>Browse Discover</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </section>
            ) : null}

            {activeTab === "listings" ? (
              <div className="space-y-6">
                <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#1a1d1a]">
                        My Lend Listings
                      </h2>
                      <p className="mt-1 text-sm text-[#5d615c]">
                        Items you have shared for community borrowing.
                      </p>
                    </div>
                    <Link
                      href="/items/new"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#2f523e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#243f30]"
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
                          className="rounded-xl border border-[#e5dfd4] bg-[#faf8f4] p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={`/items/${item.id}`}
                              className="font-semibold text-[#1a1d1a] no-underline hover:text-[#2f523e]"
                            >
                              {item.name}
                            </Link>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(item.status)}`}
                            >
                              {item.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#5d615c]">
                            {item.location} · {item.category.replace(/_/g, " ")}
                          </p>
                          {item.status === "REJECTED" && item.rejectionReason ? (
                            <p className="mt-2 rounded-lg bg-[#fbeee9] px-2.5 py-1.5 text-xs text-[#9b3d2a]">
                              Reason: {item.rejectionReason}
                            </p>
                          ) : null}
                          <div className="mt-3 flex items-center gap-3 text-xs font-semibold">
                            <Link
                              href={`/items/${item.id}`}
                              className="text-[#2f523e] hover:underline"
                            >
                              View
                            </Link>
                            <Link
                              href={`/items/${item.id}/edit`}
                              className="text-[#b57734] hover:underline"
                            >
                              Edit Listing
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-6 rounded-2xl border border-dashed border-[#dfd8cc] bg-[#f9f7f3] p-8 text-center">
                      <HandHelping
                        className="mx-auto h-8 w-8 text-[#8a867e]"
                        aria-hidden="true"
                      />
                      <h3 className="mt-3 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#1a1d1a]">
                        No Lend Listings Published
                      </h3>
                      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5d615c]">
                        Share an item with photographs and details to submit it
                        for community moderation.
                      </p>
                      <Link
                        href="/items/new"
                        className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#2f523e] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#243f30]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>List Your First Item</span>
                      </Link>
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs sm:p-7">
                  <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#1a1d1a]">
                    My Donations
                  </h2>
                  {data.myDonations.length > 0 ? (
                    <div className="mt-4 space-y-3">
                      {data.myDonations.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between rounded-xl border border-[#e5dfd4] bg-[#faf8f4] px-4 py-3"
                        >
                          <span className="text-sm font-semibold text-[#1a1d1a]">
                            {d.name}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(d.status)}`}
                          >
                            {d.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-[#dfd8cc] bg-[#f9f7f3] p-5 text-sm text-[#5d615c]">
                      <Gift className="h-5 w-5 shrink-0 text-[#b57734]" aria-hidden="true" />
                      <span>
                        No donated items recorded yet. Donations you publish
                        will appear here with their moderation status.
                      </span>
                    </div>
                  )}
                </section>
              </div>
            ) : null}

            {activeTab === "swaps" ? (
              <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs sm:p-7">
                <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#1a1d1a]">
                  My Swap Proposals
                </h2>
                <p className="mt-1 text-sm text-[#5d615c]">
                  Incoming and outgoing item-to-item swap proposals and private
                  exchange threads.
                </p>

                {data.mySwapProposals.length > 0 ? (
                  <div className="mt-5 divide-y divide-[#efeae1]">
                    {data.mySwapProposals.map((sp) => (
                      <Link
                        key={sp.id}
                        href={`/swaps/${sp.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 py-4 no-underline hover:bg-[#faf8f4]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1a1d1a]">
                            {sp.offeredItemName} ↔ {sp.targetItemName}
                          </p>
                          <p className="text-xs text-[#5d615c]">
                            {sp.direction === "incoming"
                              ? `Proposed by ${sp.counterpartyName}`
                              : `Sent to ${sp.counterpartyName}`}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(sp.status)}`}
                        >
                          {sp.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-2xl border border-dashed border-[#dfd8cc] bg-[#f9f7f3] p-8 text-center">
                    <RefreshCw
                      className="mx-auto h-8 w-8 text-[#8a867e]"
                      aria-hidden="true"
                    />
                    <h3 className="mt-3 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#1a1d1a]">
                      No Swap Proposals Yet
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5d615c]">
                      Open any approved item on Discover to propose an
                      item-to-item swap, or join a scheduled Swap Event.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                      <Link
                        href="/home"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#2f523e] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#243f30]"
                      >
                        <span>Browse Discover</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/swap-events"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd8cc] px-5 py-2.5 text-xs font-semibold text-[#1a1d1a] hover:bg-[#f7f4ef]"
                      >
                        <span>Swap Events</span>
                      </Link>
                    </div>
                  </div>
                )}
              </section>
            ) : null}

            {activeTab === "account" ? (
              <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs sm:p-7">
                <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#1a1d1a]">
                  Account &amp; Security
                </h2>
                <p className="mt-1 text-sm text-[#5d615c]">
                  Managed securely via Firebase Google Sign-In and HTTP-only
                  server sessions.
                </p>

                <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#e5dfd4] bg-[#faf8f4] p-4">
                    <dt className="text-xs font-medium text-[#5d615c]">
                      Display Name
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-[#1a1d1a]">
                      {data.profile.displayName}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[#e5dfd4] bg-[#faf8f4] p-4">
                    <dt className="text-xs font-medium text-[#5d615c]">
                      Verified Google Email
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#1a1d1a]">
                      <Mail className="h-3.5 w-3.5 text-[#2f523e]" aria-hidden="true" />
                      <span className="truncate">{data.profile.email}</span>
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[#e5dfd4] bg-[#faf8f4] p-4">
                    <dt className="text-xs font-medium text-[#5d615c]">
                      Access Level
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-[#2f523e]">
                      {isAdmin ? "Administrator (User & Admin Modes)" : role}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[#e5dfd4] bg-[#faf8f4] p-4">
                    <dt className="text-xs font-medium text-[#5d615c]">
                      Contact Number
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-[#1a1d1a]">
                      {data.profile.contactNumber || "Not added yet"}
                    </dd>
                  </div>
                </dl>
              </section>
            ) : null}
          </div>

          {/* RIGHT 4 COLUMNS: Curated Editorial Sidebar Cards */}
          <aside className="space-y-6 lg:col-span-4">
            {/* Profile Readiness */}
            <div className="rounded-2xl border border-[#D4DFCC] bg-[#EFF4EB] p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#1a1d1a]">
                  <UserCheck className="h-4 w-4 text-[#2f523e]" aria-hidden="true" />
                  <span>Profile Readiness</span>
                </h3>
                <span className="text-xs font-bold text-[#2f523e]">
                  {completionPct}%
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#efeae1]">
                <div
                  className="h-full rounded-full bg-[#2f523e] transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <ul className="mt-4 space-y-2">
                {profileChecks.map((check) => (
                  <li
                    key={check.label}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-[#5d615c]">{check.label}</span>
                    <span
                      className={
                        check.done
                          ? "inline-flex items-center gap-1 font-semibold text-[#2f523e]"
                          : "font-medium text-[#8a867e]"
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

            {/* Upcoming Swap Events (Real Firestore Data) */}
            <div className="rounded-2xl border border-[#EFE0B6] bg-[#FBF5E4] p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#1a1d1a]">
                  <Calendar className="h-4 w-4 text-[#b57734]" aria-hidden="true" />
                  <span>Swap Events</span>
                </h3>
                <Link
                  href="/swap-events"
                  className="text-xs font-semibold text-[#2f523e] hover:underline"
                >
                  View all
                </Link>
              </div>

              {data.upcomingSwapEvents.length > 0 ? (
                <ul className="mt-4 space-y-3">
                  {data.upcomingSwapEvents.slice(0, 3).map((ev) => (
                    <li
                      key={ev.id}
                      className="rounded-xl border border-[#efeae1] bg-[#faf8f4] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1a1d1a]">
                          {ev.name}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(ev.status)}`}
                        >
                          {ev.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      {ev.scheduledDay ? (
                        <p className="mt-1 text-xs text-[#5d615c]">
                          {ev.scheduledDay}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs leading-relaxed text-[#5d615c]">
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
