"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Plus,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { RoleModeSwitcher } from "@/components/shell/RoleModeSwitcher";
import { SignOutButton } from "@/features/authentication/components/SignOutButton";
import type {
  AdminDashboardData,
  AdminUserSummary,
} from "@/lib/dashboard/admin-dashboard.server";
import { ANTLERS_SIDEBAR_SPRING } from "@/lib/motion/presets";
import type { SharedItem } from "@/types/domain";

type AdminTab = "overview" | "moderation" | "users" | "swaps" | "security";

interface AdminDashboardViewProps {
  data: AdminDashboardData;
  adminEmail: string;
  adminDisplayName: string;
  initialTab: AdminTab;
}

const ADMIN_TABS: Array<{ id: AdminTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "moderation", label: "Moderation" },
  { id: "users", label: "Members" },
  { id: "swaps", label: "Swap Events" },
  { id: "security", label: "Security & Health" },
];

export function AdminDashboardView({
  data,
  adminEmail,
  adminDisplayName,
  initialTab,
}: AdminDashboardViewProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  // Sync active tab when navigating between /admin?tab=... links from the sidebar
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [itemFilter, setItemFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  // Confirmation modal state for sensitive/destructive actions
  const [pendingAction, setPendingAction] = useState<
    | { type: "moderate"; item: SharedItem; decision: "APPROVE" | "REJECT" }
    | { type: "userStatus"; user: AdminUserSummary; status: "ACTIVE" | "SUSPENDED" | "BANNED" }
    | null
  >(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Real Create Swap Event form state
  const [eventName, setEventName] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [eventDay, setEventDay] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [eventDeadline, setEventDeadline] = useState("");
  const [eventMax, setEventMax] = useState("50");
  const [creatingEvent, setCreatingEvent] = useState(false);

  // Admin registered participants viewer state
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [participantsByEvent, setParticipantsByEvent] = useState<
    Record<
      string,
      Array<{
        uid: string;
        displayName: string;
        email: string;
        status: string;
        registeredAt: string;
      }>
    >
  >({});
  const [loadingParticipants, setLoadingParticipants] = useState<string | null>(
    null
  );

  const toggleEventParticipants = async (eventId: string) => {
    if (expandedEventId === eventId) {
      setExpandedEventId(null);
      return;
    }
    setExpandedEventId(eventId);
    setLoadingParticipants(eventId);
    try {
      const res = await fetch(
        `/api/admin/swap-events/${encodeURIComponent(eventId)}/registrations`
      );
      const body = (await res.json().catch(() => ({}))) as {
        data?: {
          participants?: Array<{
            uid: string;
            displayName: string;
            email: string;
            status: string;
            registeredAt: string;
          }>;
        };
      };
      if (res.ok && Array.isArray(body.data?.participants)) {
        setParticipantsByEvent((prev) => ({
          ...prev,
          [eventId]: body.data!.participants!,
        }));
      }
    } finally {
      setLoadingParticipants(null);
    }
  };

  // Close confirmation modal with Escape key for keyboard accessibility
  useEffect(() => {
    if (!pendingAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && busyId === null) {
        setPendingAction(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingAction, busyId]);

  const pendingItems = data.items.filter((i) => i.status === "PENDING");
  const approvedItems = data.items.filter((i) => i.status === "APPROVED");
  const filteredItems =
    itemFilter === "ALL"
      ? data.items
      : data.items.filter((i) => i.status === itemFilter);

  const executePendingAction = async () => {
    if (!pendingAction) return;
    setFeedback(null);

    try {
      if (pendingAction.type === "moderate") {
        setBusyId(pendingAction.item.id);
        const res = await fetch(
          `/api/admin/items/${encodeURIComponent(pendingAction.item.id)}/moderate`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              decision: pendingAction.decision,
              rejectionReason:
                pendingAction.decision === "REJECT"
                  ? rejectionReason.trim() || undefined
                  : undefined,
            }),
          }
        );
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        if (!res.ok) {
          throw new Error(body.message || "Moderation request failed.");
        }
        setFeedback({
          tone: "success",
          text: body.message || "Listing moderation updated.",
        });
      } else {
        setBusyId(pendingAction.user.uid);
        const res = await fetch(
          `/api/admin/users/${encodeURIComponent(pendingAction.user.uid)}/status`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: pendingAction.status }),
          }
        );
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        if (!res.ok) {
          throw new Error(body.message || "Unable to update user status.");
        }
        setFeedback({
          tone: "success",
          text: body.message || "Member status updated.",
        });
      }

      setPendingAction(null);
      setRejectionReason("");
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Operation failed.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateSwapEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setCreatingEvent(true);

    try {
      const res = await fetch("/api/admin/swap-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: eventName,
          description: eventDescription,
          scheduledDay: eventDay || undefined,
          location: eventLocation || undefined,
          registrationDeadline: eventDeadline || undefined,
          maxParticipants: Number(eventMax) || 50,
          status: "REGISTRATION_OPEN",
          isWeekly: true,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        throw new Error(body.message || "Failed to create swap event.");
      }
      setEventName("");
      setEventDescription("");
      setEventDay("");
      setEventMax("50");
      setFeedback({
        tone: "success",
        text: body.message || "Swap event published to Firestore.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Unable to create swap event.",
      });
    } finally {
      setCreatingEvent(false);
    }
  };

  return (
    <div className="antlers-workspace min-h-dvh text-[#29332D] dark:text-[#faf6f1]">
      {/* Distinct Editorial Admin Console Header (Organic Light / Deep Slate-Charcoal Dark) */}
      <header className="border-b border-[#E8E8DF] bg-white text-[#29332D] dark:border-[#2a312c] dark:bg-[#171b18] dark:text-[#f8f6f2]">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A9BCA0] bg-[#E9F1E7] px-3 py-0.5 text-[11px] font-semibold text-[#244B38] dark:border-[#7ea384]/40 dark:bg-[#2f523e]/45 dark:text-[#c4e0c9]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Admin Mode · Verified Allowlist</span>
                </span>
                <span className="text-xs text-[#737D74] dark:text-[#a6b0a8]">{adminEmail}</span>
              </div>
              <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold tracking-tight text-[#29332D] dark:text-[#f8f6f2] sm:text-3xl">
                Antlers Administration
              </h1>
              <p className="mt-1 text-xs text-[#5B665E] dark:text-[#a6b0a8]">
                Signed in as {adminDisplayName}. Every mutation is revalidated
                server-side via Firebase session cookies.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <RoleModeSwitcher tone="light" />
              <SignOutButton />
            </div>
          </div>

          {/* Admin Section Tabs */}
          <nav
            role="tablist"
            aria-label="Admin Console Sections"
            className="no-scrollbar mt-7 flex gap-1 overflow-x-auto border-t border-[#E8E8DF] pt-3 dark:border-white/10"
          >
            {ADMIN_TABS.map((tab) => {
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
                      ? "text-[#244B38] dark:text-[#f8f6f2]"
                      : "text-[#5B665E] hover:bg-[#E9F1E7]/70 hover:text-[#244B38] dark:text-[#a6b0a8] dark:hover:bg-white/[0.06] dark:hover:text-[#f8f6f2]"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="antlers-admin-tab"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.1 }
                          : ANTLERS_SIDEBAR_SPRING
                      }
                      className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[#244B38] dark:bg-[#7ea384]"
                    />
                  ) : null}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
        {feedback ? (
          <div
            role="status"
            className={`mb-6 flex items-center justify-between rounded-2xl border px-5 py-3.5 text-sm font-medium ${
              feedback.tone === "success"
                ? "border-[#c4d9cb] bg-[#e7f0ea] text-[#264734]"
                : "border-[#efc9bd] bg-[#fbeee9] text-[#9b3d2a]"
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="cursor-pointer text-xs underline"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {/* Real Firestore Live Metrics Strip — Multi-Pastel Editorial KPI Cards */}
        <section
          aria-label="Live Platform Totals"
          className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          {[
            {
              label: "Registered Members",
              value: data.users.length,
              tab: "users" as AdminTab,
              tint: "border-[#EDD1D2] bg-[#FAF0F0] hover:border-[#D9A7A8]",
              num: "text-[#9C5B60]",
            },
            {
              label: "Pending Moderation",
              value: pendingItems.length,
              tab: "moderation" as AdminTab,
              tint: "border-[#EFE0B6] bg-[#FBF5E4] hover:border-[#D8B45C]",
              num: "text-[#916D1F]",
            },
            {
              label: "Approved Listings",
              value: approvedItems.length,
              tab: "moderation" as AdminTab,
              tint: "border-[#D4DFCC] bg-[#EFF4EB] hover:border-[#87977A]",
              num: "text-[#435739]",
            },
            {
              label: "Swap Events",
              value: data.swapEvents.length,
              tab: "swaps" as AdminTab,
              tint: "border-[#CBE2E5] bg-[#ECF5F6] hover:border-[#8EBBC0]",
              num: "text-[#356F76]",
            },
          ].map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={() => setActiveTab(stat.tab)}
              className={`cursor-pointer rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-sm ${stat.tint}`}
            >
              <p className={`font-[family-name:var(--font-playfair)] text-3xl font-bold ${stat.num}`}>
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-medium text-[#5d615c]">
                {stat.label}
              </p>
            </button>
          ))}
        </section>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#1a1d1a]">
                  Pending Moderation Queue
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("moderation")}
                  className="cursor-pointer text-xs font-semibold text-[#2f523e] hover:underline"
                >
                  Open queue →
                </button>
              </div>
              {pendingItems.length > 0 ? (
                <div className="mt-4 divide-y divide-[#efeae1]">
                  {pendingItems.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1a1d1a]">
                          {item.name}
                        </p>
                        <p className="text-xs text-[#5d615c]">
                          {item.ownerUsername} · {item.location}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({ type: "moderate", item, decision: "APPROVE" })
                          }
                          className="cursor-pointer rounded-full bg-[#2f523e] px-3 py-1 text-xs font-semibold text-white hover:bg-[#243f30]"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({ type: "moderate", item, decision: "REJECT" })
                          }
                          className="cursor-pointer rounded-full border border-[#efc9bd] bg-[#fbeee9] px-3 py-1 text-xs font-semibold text-[#9b3d2a] hover:bg-[#f6dfd6]"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-[#dfd8cc] bg-[#f9f7f3] p-6 text-center">
                  <CheckSquare
                    className="mx-auto h-6 w-6 text-[#2f523e]"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-sm font-semibold text-[#1a1d1a]">
                    Moderation queue is clear
                  </p>
                  <p className="mt-1 text-xs text-[#5d615c]">
                    New member listings awaiting review will appear here
                    automatically.
                  </p>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs lg:col-span-5">
              <h2 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#1a1d1a]">
                Infrastructure Status
              </h2>
              <p className="mt-1 text-xs text-[#5d615c]">
                Live server configuration state from `.env`.
              </p>
              <ul className="mt-4 space-y-2.5">
                {[
                  { label: "Firebase Admin & Firestore", ok: data.services.firebaseAdmin },
                  { label: "Cloudinary Media Storage", ok: data.services.cloudinary },
                  { label: "Upstash Redis Cache", ok: data.services.upstashRedis },
                  { label: "Brevo Transactional Email", ok: data.services.brevo },
                ].map((svc) => (
                  <li
                    key={svc.label}
                    className="flex items-center justify-between rounded-xl border border-[#efeae1] bg-[#faf8f4] px-4 py-3 text-xs"
                  >
                    <span className="font-medium text-[#1a1d1a]">{svc.label}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                        svc.ok
                          ? "bg-[#e7f0ea] text-[#264734]"
                          : "bg-[#fcf3e6] text-[#8f5b20]"
                      }`}
                    >
                      {svc.ok ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                      )}
                      {svc.ok ? "Connected" : "Unconfigured"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}

        {/* TAB 2: LISTING MODERATION */}
        {activeTab === "moderation" ? (
          <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#1a1d1a]">
                  Listing Moderation
                </h2>
                <p className="mt-1 text-sm text-[#5d615c]">
                  Approve or reject community listings directly in Firestore.
                </p>
              </div>
              <div className="inline-flex rounded-full border border-[#dfd8cc] bg-[#f7f4ef] p-1">
                {(["PENDING", "APPROVED", "REJECTED", "ALL"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setItemFilter(f)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      itemFilter === f
                        ? "bg-[#1a1d1a] text-white"
                        : "text-[#5d615c] hover:text-[#1a1d1a]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredItems.length > 0 ? (
              <div className="mt-5 divide-y divide-[#efeae1]">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                  >
                    <div className="flex items-center gap-3.5">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-14 w-14 shrink-0 rounded-xl border border-[#e5dfd4] object-cover"
                        />
                      ) : null}
                      <div>
                        <a
                          href={`/items/${item.id}`}
                          className="text-sm font-semibold text-[#1a1d1a] hover:text-[#2f523e] hover:underline"
                        >
                          {item.name}
                        </a>
                        <p className="text-xs text-[#5d615c]">
                          {item.ownerUsername} · {item.category.replace(/_/g, " ")} ·{" "}
                          {item.location} · <strong>{item.status}</strong>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {item.status !== "APPROVED" ? (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() =>
                            setPendingAction({ type: "moderate", item, decision: "APPROVE" })
                          }
                          className="min-h-[40px] cursor-pointer rounded-full bg-[#2f523e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#243f30] disabled:opacity-50"
                        >
                          Approve
                        </button>
                      ) : null}
                      {item.status !== "REJECTED" ? (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() =>
                            setPendingAction({ type: "moderate", item, decision: "REJECT" })
                          }
                          className="min-h-[40px] cursor-pointer rounded-full border border-[#efc9bd] bg-[#fbeee9] px-4 py-2 text-xs font-semibold text-[#9b3d2a] hover:bg-[#f6dfd6] disabled:opacity-50"
                        >
                          Reject
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-[#dfd8cc] bg-[#f9f7f3] p-8 text-center text-sm text-[#5d615c]">
                No listings in the <strong>{itemFilter}</strong> queue.
              </div>
            )}
          </section>
        ) : null}

        {/* TAB 3: USER MANAGEMENT */}
        {activeTab === "users" ? (
          <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs">
            <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#1a1d1a]">
              Registered Members
            </h2>
            <p className="mt-1 text-sm text-[#5d615c]">
              Real Firestore user profiles. Allowlisted administrators are
              protected from suspension or bans.
            </p>

            {data.users.length > 0 ? (
              <>
                {/* Mobile Member Cards (< 768px — avoids cramped horizontal table scrolling) */}
                <div className="mt-5 space-y-3 md:hidden">
                  {data.users.map((u) => (
                    <div
                      key={u.uid}
                      className="rounded-xl border border-[#efeae1] bg-[#faf8f4] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#1a1d1a]">
                            {u.displayName}
                          </p>
                          <p className="break-all text-xs text-[#5d615c]">
                            {u.email}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#e5dfd4] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1a1d1a]">
                          {u.status}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#efeae1] pt-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.isAllowlistedAdmin
                              ? "bg-[#e7f0ea] text-[#264734]"
                              : "bg-[#f1ede6] text-[#5d615c]"
                          }`}
                        >
                          {u.isAllowlistedAdmin ? "ADMIN (Allowlisted)" : u.role}
                        </span>

                        {u.isAllowlistedAdmin ? (
                          <span className="text-xs text-[#8a867e]">Protected</span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            {u.status !== "ACTIVE" ? (
                              <button
                                type="button"
                                disabled={busyId === u.uid}
                                onClick={() =>
                                  setPendingAction({
                                    type: "userStatus",
                                    user: u,
                                    status: "ACTIVE",
                                  })
                                }
                                className="min-h-[40px] cursor-pointer rounded-full bg-[#2f523e] px-4 py-1.5 text-xs font-semibold text-white"
                              >
                                Activate
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={busyId === u.uid}
                                  onClick={() =>
                                    setPendingAction({
                                      type: "userStatus",
                                      user: u,
                                      status: "SUSPENDED",
                                    })
                                  }
                                  className="min-h-[40px] cursor-pointer rounded-full border border-[#edd3ad] bg-[#fcf3e6] px-4 py-1.5 text-xs font-semibold text-[#8f5b20]"
                                >
                                  Suspend
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === u.uid}
                                  onClick={() =>
                                    setPendingAction({
                                      type: "userStatus",
                                      user: u,
                                      status: "BANNED",
                                    })
                                  }
                                  className="min-h-[40px] cursor-pointer rounded-full border border-[#efc9bd] bg-[#fbeee9] px-4 py-1.5 text-xs font-semibold text-[#9b3d2a]"
                                >
                                  Ban
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop & Tablet Member Table (>= 768px) */}
                <div className="mt-5 hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[620px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#e5dfd4] text-xs uppercase tracking-wider text-[#5d615c]">
                      <th className="py-3 pr-4">Member</th>
                      <th className="py-3 pr-4">Role</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#efeae1]">
                    {data.users.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-[#1a1d1a]">
                            {u.displayName}
                          </p>
                          <p className="text-xs text-[#5d615c]">{u.email}</p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              u.isAllowlistedAdmin
                                ? "bg-[#e7f0ea] text-[#264734]"
                                : "bg-[#f1ede6] text-[#5d615c]"
                            }`}
                          >
                            {u.isAllowlistedAdmin ? "ADMIN (Allowlisted)" : u.role}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-semibold text-[#1a1d1a]">
                          {u.status}
                        </td>
                        <td className="py-3.5 text-right">
                          {u.isAllowlistedAdmin ? (
                            <span className="text-xs text-[#8a867e]">
                              Protected
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              {u.status !== "ACTIVE" ? (
                                <button
                                  type="button"
                                  disabled={busyId === u.uid}
                                  onClick={() =>
                                    setPendingAction({
                                      type: "userStatus",
                                      user: u,
                                      status: "ACTIVE",
                                    })
                                  }
                                  className="cursor-pointer rounded-full bg-[#2f523e] px-3 py-1 text-xs font-semibold text-white"
                                >
                                  Activate
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={busyId === u.uid}
                                    onClick={() =>
                                      setPendingAction({
                                        type: "userStatus",
                                        user: u,
                                        status: "SUSPENDED",
                                      })
                                    }
                                    className="cursor-pointer rounded-full border border-[#edd3ad] bg-[#fcf3e6] px-3 py-1 text-xs font-semibold text-[#8f5b20]"
                                  >
                                    Suspend
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyId === u.uid}
                                    onClick={() =>
                                      setPendingAction({
                                        type: "userStatus",
                                        user: u,
                                        status: "BANNED",
                                      })
                                    }
                                    className="cursor-pointer rounded-full border border-[#efc9bd] bg-[#fbeee9] px-3 py-1 text-xs font-semibold text-[#9b3d2a]"
                                  >
                                    Ban
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-[#dfd8cc] bg-[#f9f7f3] p-8 text-center">
                <Users className="mx-auto h-7 w-7 text-[#8a867e]" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-[#1a1d1a]">
                  No member profiles stored yet
                </p>
                <p className="mt-1 text-xs text-[#5d615c]">
                  Member profiles are created automatically in Firestore on
                  verified Google Sign-In.
                </p>
              </div>
            )}
          </section>
        ) : null}

        {/* TAB 4: SWAP EVENTS MANAGEMENT */}
        {activeTab === "swaps" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs lg:col-span-5">
              <h2 className="flex items-center gap-2 font-[family-name:var(--font-playfair)] text-xl font-bold text-[#1a1d1a]">
                <Plus className="h-5 w-5 text-[#2f523e]" aria-hidden="true" />
                <span>Schedule Swap Event</span>
              </h2>
              <p className="mt-1 text-xs text-[#5d615c]">
                Creates a real event document in Firestore `swapEvents` that
                appears immediately on `/swap-events`.
              </p>

              <form onSubmit={handleCreateSwapEvent} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1a1d1a]">
                    Event Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="e.g. Weekend Community Swap"
                    className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#1a1d1a] focus:border-[#2f523e] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1a1d1a]">
                    Description
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={eventDescription}
                    onChange={(e) => setEventDescription(e.target.value)}
                    placeholder="Describe eligibility, exchange rules, and timing..."
                    className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#1a1d1a] focus:border-[#2f523e] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d1a]">
                      Scheduled Day
                    </label>
                    <input
                      type="text"
                      value={eventDay}
                      onChange={(e) => setEventDay(e.target.value)}
                      placeholder="Sunday 6 PM"
                      className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2 text-sm text-[#1a1d1a] focus:border-[#2f523e] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d1a]">
                      Max Participants
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={500}
                      value={eventMax}
                      onChange={(e) => setEventMax(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2 text-sm text-[#1a1d1a] focus:border-[#2f523e] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d1a]">
                      Location (optional)
                    </label>
                    <input
                      type="text"
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      placeholder="e.g. Community Lawn"
                      className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2 text-sm text-[#1a1d1a] focus:border-[#2f523e] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1a1d1a]">
                      Reg. Deadline (optional)
                    </label>
                    <input
                      type="date"
                      value={eventDeadline}
                      onChange={(e) => setEventDeadline(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3.5 py-2 text-sm text-[#1a1d1a] focus:border-[#2f523e] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={creatingEvent}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2f523e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#243f30] disabled:opacity-60"
                >
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {creatingEvent ? "Publishing..." : "Publish Swap Event"}
                  </span>
                </button>
              </form>
            </section>

            <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs lg:col-span-7">
              <h2 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#1a1d1a]">
                Published Swap Events ({data.swapEvents.length})
              </h2>
              {data.swapEvents.length > 0 ? (
                <div className="mt-4 divide-y divide-[#efeae1]">
                  {data.swapEvents.map((ev) => (
                    <div key={ev.id} className="py-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-[#1a1d1a]">{ev.name}</p>
                        <span className="rounded-full bg-[#e7f0ea] px-2.5 py-0.5 text-[11px] font-semibold text-[#264734]">
                          {ev.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5d615c]">
                        {ev.description}
                      </p>
                      <p className="mt-1.5 text-[11px] text-[#8a867e]">
                        Capacity: {ev.approvedParticipantCount}/{ev.maxParticipants}
                        {ev.scheduledDay ? ` · ${ev.scheduledDay}` : ""}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {ev.status !== "REGISTRATION_OPEN" ? (
                          <button
                            type="button"
                            disabled={busyId === ev.id}
                            onClick={async () => {
                              setBusyId(ev.id);
                              try {
                                const res = await fetch(
                                  `/api/admin/swap-events/${encodeURIComponent(ev.id)}`,
                                  {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ status: "REGISTRATION_OPEN" }),
                                  }
                                );
                                if (res.ok) router.refresh();
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="cursor-pointer rounded-full bg-[#2f523e] px-3 py-1 text-[11px] font-semibold text-white"
                          >
                            Open Registration
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === ev.id}
                            onClick={async () => {
                              setBusyId(ev.id);
                              try {
                                const res = await fetch(
                                  `/api/admin/swap-events/${encodeURIComponent(ev.id)}`,
                                  {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ status: "REGISTRATION_CLOSED" }),
                                  }
                                );
                                if (res.ok) router.refresh();
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="cursor-pointer rounded-full border border-[#dfd8cc] px-3 py-1 text-[11px] font-semibold text-[#5d615c]"
                          >
                            Close Registration
                          </button>
                        )}
                        {ev.status !== "COMPLETED" && ev.status !== "CANCELLED" ? (
                          <button
                            type="button"
                            disabled={busyId === ev.id}
                            onClick={async () => {
                              setBusyId(ev.id);
                              try {
                                const res = await fetch(
                                  `/api/admin/swap-events/${encodeURIComponent(ev.id)}`,
                                  {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ status: "COMPLETED" }),
                                  }
                                );
                                if (res.ok) router.refresh();
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="cursor-pointer rounded-full border border-[#c4d9cb] bg-[#e7f0ea] px-3 py-1 text-[11px] font-semibold text-[#264734]"
                          >
                            Mark Completed
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => void toggleEventParticipants(ev.id)}
                          className="cursor-pointer rounded-full border border-[#dfd8cc] bg-[#faf8f4] px-3 py-1 text-[11px] font-semibold text-[#1a1d1a]"
                        >
                          {expandedEventId === ev.id
                            ? "Hide Participants"
                            : "View Participants"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === ev.id}
                          onClick={async () => {
                            if (!window.confirm(`Cancel "${ev.name}"?`)) return;
                            setBusyId(ev.id);
                            try {
                              const res = await fetch(
                                `/api/admin/swap-events/${encodeURIComponent(ev.id)}`,
                                {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ status: "CANCELLED" }),
                                }
                              );
                              if (res.ok) router.refresh();
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="cursor-pointer rounded-full border border-[#efc9bd] bg-[#fbeee9] px-3 py-1 text-[11px] font-semibold text-[#9b3d2a]"
                        >
                          Cancel Event
                        </button>
                      </div>
                      {expandedEventId === ev.id ? (
                        <div className="mt-3 rounded-xl border border-[#efeae1] bg-[#faf8f4] p-3 text-xs">
                          {loadingParticipants === ev.id ? (
                            <p className="text-[#5d615c]">
                              Loading registered participants...
                            </p>
                          ) : (participantsByEvent[ev.id]?.length ?? 0) > 0 ? (
                            <ul className="space-y-1.5">
                              {participantsByEvent[ev.id]!.map((p) => (
                                <li
                                  key={p.uid}
                                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efeae1] pb-1.5 last:border-0 last:pb-0"
                                >
                                  <span className="font-semibold text-[#1a1d1a]">
                                    {p.displayName}
                                  </span>
                                  <span className="break-all text-[#5d615c]">
                                    {p.email}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-[#5d615c]">
                              No registered participants yet.
                            </p>
                          )}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-dashed border-[#dfd8cc] bg-[#f9f7f3] p-8 text-center text-sm text-[#5d615c]">
                  No swap events have been created yet. Use the form to schedule
                  the first community swap.
                </div>
              )}
            </section>
          </div>
        ) : null}

        {/* TAB 5: SECURITY & HEALTH */}
        {activeTab === "security" ? (
          <section className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs sm:p-8">
            <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#1a1d1a]">
              Administrative Security Posture
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5d615c]">
              Admin privileges are restricted strictly to verified Google
              accounts matching the centralized server-side allowlist
              (`src/lib/auth/admin-allowlist.server.ts`). Every `/admin` page
              load and `/api/admin/*` request re-verifies the HTTP-only Firebase
              session cookie on the server.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#e5dfd4] bg-[#faf8f4] p-4">
                <p className="text-xs font-medium text-[#5d615c]">
                  Current Verified Administrator
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1a1d1a]">
                  {adminEmail}
                </p>
              </div>
              <div className="rounded-xl border border-[#e5dfd4] bg-[#faf8f4] p-4">
                <p className="text-xs font-medium text-[#5d615c]">
                  Session Verification
                </p>
                <p className="mt-1 text-sm font-semibold text-[#2f523e]">
                  HTTP-only Firebase Session Cookie (Server-Verified)
                </p>
              </div>
            </div>
          </section>
        ) : null}
      </div>

      {/* Confirmation Modal for Sensitive Admin Actions */}
      {pendingAction ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-confirm-title"
          onClick={() => busyId === null && setPendingAction(null)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0f1210]/70 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fcf3e6] text-[#b57734]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3
                id="admin-confirm-title"
                className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#1a1d1a]"
              >
                Confirm Action
              </h3>
            </div>

            <p className="mt-3 text-sm text-[#5d615c]">
              {pendingAction.type === "moderate"
                ? `Are you sure you want to ${pendingAction.decision.toLowerCase()} "${pendingAction.item.name}"?`
                : `Are you sure you want to set ${pendingAction.user.email} to ${pendingAction.status}?`}
            </p>

            {pendingAction.type === "moderate" &&
            pendingAction.decision === "REJECT" ? (
              <div className="mt-4">
                <label className="block text-xs font-semibold text-[#1a1d1a]">
                  Rejection Reason (optional)
                </label>
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Photo unclear or missing item details"
                  className="mt-1.5 w-full rounded-xl border border-[#dfd8cc] bg-[#faf8f4] px-3 py-2 text-sm text-[#1a1d1a]"
                />
              </div>
            ) : null}

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="cursor-pointer rounded-full border border-[#dfd8cc] px-4 py-2 text-xs font-semibold text-[#1a1d1a] hover:bg-[#f7f4ef]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => void executePendingAction()}
                className="cursor-pointer rounded-full bg-[#1a1d1a] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2f523e] disabled:opacity-60"
              >
                {busyId ? "Applying..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
