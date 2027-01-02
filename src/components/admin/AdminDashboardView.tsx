"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Gift,
  Plus,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { AnimatedCounter } from "@/components/dashboard/editorial/AnimatedCounter";
import { EditorialBotanicalAccent } from "@/components/dashboard/editorial/EditorialBotanicalAccent";
import { EditorialDonutChart } from "@/components/dashboard/editorial/EditorialDonutChart";
import { EditorialProgressRing } from "@/components/dashboard/editorial/EditorialProgressRing";
import { RoleModeSwitcher } from "@/components/shell/RoleModeSwitcher";
import { HoldToConfirmButton } from "@/components/ui/HoldToConfirmButton";
import { ItemThumbnail } from "@/components/ui/ItemImagePreview";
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
  const heroRef = useRef<HTMLElement>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  // Sync active tab when navigating between /admin?tab=... links from the sidebar
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => setIsCompactViewport(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Subtle parallax on desktop only — disabled on mobile/tablet for smooth touch scrolling
  const disableParallax = Boolean(prefersReducedMotion) || isCompactViewport;
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroBgY = useTransform(
    heroScroll,
    [0, 1],
    disableParallax ? [0, 0] : [0, 24]
  );
  const heroBgScale = useTransform(
    heroScroll,
    [0, 1],
    disableParallax ? [1, 1] : [1, 1.05]
  );

  const [itemFilter, setItemFilter] = useState<
    "ALL" | "PENDING" | "APPROVED" | "REJECTED"
  >("PENDING");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  // Confirmation modal state for sensitive/destructive actions
  const [pendingAction, setPendingAction] = useState<
    | { type: "moderate"; item: SharedItem; decision: "APPROVE" | "REJECT" }
    | {
        type: "userStatus";
        user: AdminUserSummary;
        status: "ACTIVE" | "SUSPENDED" | "BANNED";
      }
    | {
        type: "userRole";
        user: AdminUserSummary;
        role: "ADMIN" | "USER";
      }
    | {
        type: "revokeGrant";
        email: string;
      }
    | null
  >(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [grantingEmail, setGrantingEmail] = useState(false);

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
  const rejectedItems = data.items.filter((i) => i.status === "REJECTED");
  const filteredItems =
    itemFilter === "ALL"
      ? data.items
      : data.items.filter((i) => i.status === itemFilter);

  const activeUsersCount = data.users.filter((u) => u.status === "ACTIVE").length;
  const suspendedUsersCount = data.users.filter(
    (u) => u.status === "SUSPENDED"
  ).length;
  const bannedUsersCount = data.users.filter((u) => u.status === "BANNED").length;

  const serviceChecks = [
    { label: "Firebase Admin & Firestore", ok: data.services.firebaseAdmin },
    { label: "Cloudinary Media Storage", ok: data.services.cloudinary },
    { label: "Upstash Redis Cache", ok: data.services.upstashRedis },
    { label: "Brevo Transactional Email", ok: data.services.brevo },
  ];
  const connectedServices = serviceChecks.filter((s) => s.ok).length;
  const infraPct = Math.round((connectedServices / serviceChecks.length) * 100);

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
      } else if (pendingAction.type === "userStatus") {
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
      } else if (pendingAction.type === "userRole") {
        setBusyId(pendingAction.user.uid);
        const res = await fetch(
          `/api/admin/users/${encodeURIComponent(pendingAction.user.uid)}/role`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role: pendingAction.role }),
          }
        );
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        if (!res.ok) {
          throw new Error(body.message || "Unable to update admin access.");
        }
        setFeedback({
          tone: "success",
          text: body.message || "Member role updated.",
        });
      } else if (pendingAction.type === "revokeGrant") {
        setBusyId(pendingAction.email);
        const res = await fetch("/api/admin/admins", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: pendingAction.email }),
        });
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        if (!res.ok) {
          throw new Error(body.message || "Unable to remove admin grant.");
        }
        setFeedback({
          tone: "success",
          text: body.message || "Administrator access removed.",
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
      setEventLocation("");
      setEventDeadline("");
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

  const handleGrantAdminByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newAdminEmail.trim().toLowerCase();
    if (!cleaned) return;
    setFeedback(null);
    setGrantingEmail(true);
    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleaned }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        throw new Error(body.message || "Unable to grant admin access.");
      }
      setNewAdminEmail("");
      setFeedback({
        tone: "success",
        text: body.message || `Administrator access granted to ${cleaned}.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Unable to grant admin access.",
      });
    } finally {
      setGrantingEmail(false);
    }
  };

  return (
    <div className="antlers-editorial-dashboard min-h-dvh text-[#2B211C] dark:text-[#F2E9DC]">
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-10 lg:pt-8">
        {/* ================================================================
            ILLUSTRATED DEEP ESPRESSO STEWARDSHIP HEADER BANNER
           ================================================================ */}
        <motion.section
          ref={heroRef}
          aria-label="Admin Console Header"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[24px] border border-[#42332B] bg-[#2B211C] text-[#F2E9DC] shadow-[0_24px_60px_-20px_rgba(43,33,28,0.45)] dark:border-[#C08045]/25 dark:bg-[#1C1410] sm:rounded-[32px]"
        >
          {/* Bespoke hand-painted walnut library studio illustration */}
          <motion.div
            style={{ y: heroBgY, scale: heroBgScale }}
            className="pointer-events-none absolute inset-0 will-change-transform"
          >
            <Image
              src="/assets/dashboard/admin-hero-scene.jpg"
              alt="Warm walnut Antlers community stewardship library and exchange studio"
              fill
              priority
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="object-cover object-right opacity-85 dark:opacity-65"
            />
          </motion.div>

          {/* Deep Espresso left scrim so operational typography is razor sharp */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#231914]/96 via-[#2B211C]/84 to-[#2B211C]/28"
          />

          <div className="relative z-10 p-5 sm:p-8 lg:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C08045]/50 bg-[#C08045]/20 px-3 py-0.5 text-[11px] font-semibold text-[#F2D3A8]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Admin Mode · Verified Allowlist</span>
                  </span>
                  <span className="break-all text-xs text-[#D5C6B5]">
                    {adminEmail}
                  </span>
                </div>

                <h1 className="mt-3 break-words font-[family-name:var(--font-playfair)] text-2xl font-bold tracking-tight text-[#F2E9DC] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                  Antlers Administration
                </h1>
                <p className="mt-2 text-sm text-[#D5C6B5]">
                  {adminDisplayName} · Moderation queue, member stewardship,
                  Swap Events, and Mystery Box operations.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("moderation")}
                    className="antlers-btn-interactive inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#C08045] px-5 py-2.5 text-xs font-semibold text-[#15100D] shadow-md hover:bg-[#D69658]"
                  >
                    <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Review Queue ({pendingItems.length})
                    </span>
                  </button>
                  <Link
                    href="/admin/mystery-box"
                    className="antlers-btn-outline-interactive inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#F2E9DC]/25 bg-[#F2E9DC]/10 px-5 py-2.5 text-xs font-semibold text-[#F2E9DC] backdrop-blur-xs hover:border-[#C08045] hover:bg-[#F2E9DC]/18"
                  >
                    <Gift className="h-3.5 w-3.5 text-[#E5AA6B]" aria-hidden="true" />
                    <span>Mystery Box Console</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="flex flex-col items-start gap-3 lg:items-end">
                <div className="flex flex-wrap items-center gap-2.5">
                  <RoleModeSwitcher tone="light" />
                  <SignOutButton className="border-[#F2E9DC]/25 bg-[#2B211C]/80 text-[#F2E9DC] hover:bg-[#3A2C24]" />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2E9DC]/18 bg-[#1F1713]/85 px-3.5 py-1.5 text-xs font-semibold text-[#F2E9DC] backdrop-blur-xs">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        pendingItems.length > 0 ? "bg-[#E5AA6B]" : "bg-[#7E9468]"
                      }`}
                    />
                    <span>
                      {pendingItems.length > 0
                        ? `${pendingItems.length} pending review`
                        : "Queue clear"}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2E9DC]/18 bg-[#1F1713]/85 px-3.5 py-1.5 text-xs font-semibold text-[#F2E9DC] backdrop-blur-xs">
                    <span>
                      {connectedServices}/{serviceChecks.length} services online
                    </span>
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
            aria-label="Admin Console Sections"
            className="no-scrollbar inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#DFD2C0] bg-[#FBF7F0] p-1.5 shadow-[0_8px_24px_-12px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713]"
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
                  className={`relative inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold transition-colors sm:min-h-[40px] sm:py-2 sm:text-sm ${
                    active
                      ? "text-[#F2E9DC] dark:text-[#15100D]"
                      : "text-[#6E5C4F] hover:text-[#2B211C] dark:text-[#CBBBA8] dark:hover:text-[#F2E9DC]"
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
                      className="absolute inset-0 rounded-full bg-[#2B211C] shadow-xs dark:bg-[#C08045]"
                    />
                  ) : null}
                  <span className="relative z-10">{tab.label}</span>
                  {tab.id === "moderation" && pendingItems.length > 0 ? (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-[#C08045] text-[#15100D] dark:bg-[#2B211C] dark:text-[#F2E9DC]"
                          : "bg-[#F2E0C8] text-[#8F5820] dark:bg-[#C08045]/25 dark:text-[#E5AA6B]"
                      }`}
                    >
                      {pendingItems.length}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Live Feedback Banner */}
        {feedback ? (
          <div
            role="status"
            className={`mt-5 flex items-center justify-between rounded-2xl border px-5 py-3.5 text-sm font-medium ${
              feedback.tone === "success"
                ? "border-[#BFD0B5] bg-[#EBF2E6] text-[#354B2E] dark:border-[#6D7A56]/40 dark:bg-[#6D7A56]/18 dark:text-[#C8D8B8]"
                : "border-[#E5BCB0] bg-[#F9EAE4] text-[#963C27] dark:border-[#A6543A]/45 dark:bg-[#A6543A]/20 dark:text-[#F0B4A4]"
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

        {/* Real Firestore Live Metrics Strip — Warm Editorial KPI Cards */}
        <section
          aria-label="Live Platform Totals"
          className="mt-6 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-4"
        >
          {[
            {
              label: "Registered Members",
              value: data.users.length,
              tab: "users" as AdminTab,
              icon: Users,
              card: "border-[#E8CFC2] bg-[#FAF0EA] hover:border-[#A6543A] dark:border-[#A6543A]/35 dark:bg-[#251A16]",
              iconBox: "bg-[#F2DFD4] text-[#9A4930] dark:bg-[#A6543A]/25 dark:text-[#F0B8A4]",
              num: "text-[#8C3F28] dark:text-[#F5C6B5]",
            },
            {
              label: "Pending Moderation",
              value: pendingItems.length,
              tab: "moderation" as AdminTab,
              icon: CheckSquare,
              card: "border-[#E5D4BD] bg-[#FAF3E8] hover:border-[#C08045] dark:border-[#C08045]/40 dark:bg-[#261C14]",
              iconBox: "bg-[#F1E2CC] text-[#945D27] dark:bg-[#C08045]/25 dark:text-[#E8B880]",
              num: "text-[#86511F] dark:text-[#F0C896]",
            },
            {
              label: "Approved Listings",
              value: approvedItems.length,
              tab: "moderation" as AdminTab,
              icon: CheckCircle2,
              card: "border-[#D4DBC9] bg-[#F2F4EC] hover:border-[#6D7A56] dark:border-[#6D7A56]/35 dark:bg-[#1E221A]",
              iconBox: "bg-[#E2E8D8] text-[#465736] dark:bg-[#6D7A56]/25 dark:text-[#C8D8B8]",
              num: "text-[#354629] dark:text-[#D5E3C8]",
            },
            {
              label: "Swap Events",
              value: data.swapEvents.length,
              tab: "swaps" as AdminTab,
              icon: Calendar,
              card: "border-[#DFD2C0] bg-[#F7EFE4] hover:border-[#8C6239] dark:border-[#B5895A]/30 dark:bg-[#211915]",
              iconBox: "bg-[#EBDEC9] text-[#6E4926] dark:bg-[#B5895A]/22 dark:text-[#E2C29B]",
              num: "text-[#5C3D1F] dark:text-[#EAD0B0]",
            },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.button
                key={stat.label}
                type="button"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                onClick={() => setActiveTab(stat.tab)}
                className={`group cursor-pointer rounded-[22px] border p-4 text-left shadow-[0_10px_28px_-16px_rgba(43,33,28,0.16)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_rgba(43,33,28,0.22)] active:scale-[0.98] sm:rounded-[24px] sm:p-5 ${stat.card}`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${stat.iconBox}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-[#8A7565] opacity-60 transition-all group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-[#CBBBA8] sm:opacity-0"
                    aria-hidden="true"
                  />
                </div>
                <p
                  className={`mt-4 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-none ${stat.num}`}
                >
                  <AnimatedCounter value={stat.value} />
                </p>
                <p className="mt-1.5 text-xs font-semibold text-[#5E4D41] dark:text-[#CBBBA8]">
                  {stat.label}
                </p>
              </motion.button>
            );
          })}
        </section>

        {/* ================================================================
            TAB 1: OVERVIEW (Analytics + Priority Queue + Infrastructure)
           ================================================================ */}
        {activeTab === "overview" ? (
          <div className="mt-7 space-y-7">
            {/* Reference 2 Inspired Operational Donut Row */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <EditorialDonutChart
                tone="espresso"
                title="Catalog Moderation Health"
                subtitle="Live listing distribution across Firestore"
                centerLabel="listings"
                segments={[
                  {
                    label: "Approved",
                    value: approvedItems.length,
                    color: "#7E9468",
                  },
                  {
                    label: "Pending Review",
                    value: pendingItems.length,
                    color: "#C08045",
                  },
                  {
                    label: "Rejected",
                    value: rejectedItems.length,
                    color: "#B56246",
                  },
                ]}
                footerNote={
                  pendingItems.length > 0
                    ? `${pendingItems.length} listing${pendingItems.length === 1 ? "" : "s"} currently awaiting moderator review.`
                    : "All submitted listings have been reviewed."
                }
              />

              <EditorialDonutChart
                tone="parchment"
                title="Community Member Standing"
                subtitle="Real-time account standing across registered users"
                centerLabel="members"
                segments={[
                  {
                    label: "Active",
                    value: activeUsersCount,
                    color: "#6D7A56",
                  },
                  {
                    label: "Suspended",
                    value: suspendedUsersCount,
                    color: "#C08045",
                  },
                  {
                    label: "Banned",
                    value: bannedUsersCount,
                    color: "#A6543A",
                  },
                ]}
                footerNote="Allowlisted administrators are protected from status suspension."
              />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="relative overflow-hidden rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] lg:col-span-7">
                <EditorialBotanicalAccent className="absolute -right-6 -top-4 h-28 w-44 opacity-40 dark:opacity-20" />
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C08045]">
                      Priority Actions
                    </p>
                    <h2 className="mt-0.5 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                      Pending Moderation Queue
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("moderation")}
                    className="cursor-pointer text-xs font-semibold text-[#C08045] hover:underline dark:text-[#E5AA6B]"
                  >
                    Open queue →
                  </button>
                </div>

                {pendingItems.length > 0 ? (
                  <div className="relative z-10 mt-5 space-y-2.5">
                    {pendingItems.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6D9C7] bg-white/85 px-4 py-3.5 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <ItemThumbnail
                            src={item.imageUrl}
                            alt={item.name}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/items/${item.id}`}
                              className="block break-words text-sm font-semibold text-[#2B211C] no-underline hover:text-[#C08045] hover:underline dark:text-[#F2E9DC]"
                            >
                              {item.name}
                            </Link>
                            <p className="break-words text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                              {item.ownerUsername} · {item.location}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                type: "moderate",
                                item,
                                decision: "APPROVE",
                              })
                            }
                            className="min-h-[44px] cursor-pointer rounded-full bg-[#2B211C] px-4 py-2 text-xs font-semibold text-[#F2E9DC] transition-colors hover:bg-[#3E2F27] dark:bg-[#C08045] dark:text-[#15100D] sm:min-h-[36px] sm:px-3.5 sm:py-1.5"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                type: "moderate",
                                item,
                                decision: "REJECT",
                              })
                            }
                            className="min-h-[44px] cursor-pointer rounded-full border border-[#E5BCB0] bg-[#F9EAE4] px-4 py-2 text-xs font-semibold text-[#963C27] hover:bg-[#F3D8CE] dark:border-[#A6543A]/45 dark:bg-[#A6543A]/20 dark:text-[#F0B4A4] sm:min-h-[36px] sm:px-3.5 sm:py-1.5"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="relative z-10 mt-5 rounded-2xl border border-dashed border-[#D6C5B0] bg-[#F5EDE1]/70 p-7 text-center dark:border-[#F2E9DC]/15 dark:bg-[#261D18]/60">
                    <CheckSquare
                      className="mx-auto h-7 w-7 text-[#6D7A56]"
                      aria-hidden="true"
                    />
                    <p className="mt-2.5 text-sm font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                      Moderation queue is clear
                    </p>
                    <p className="mt-1 text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                      New member listings awaiting review will appear here
                      automatically.
                    </p>
                  </div>
                )}
              </section>

              <section className="rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] lg:col-span-5">
                <div className="flex flex-col items-start gap-4 min-[400px]:flex-row min-[400px]:items-start min-[400px]:justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C08045]">
                      Platform Integrations
                    </p>
                    <h2 className="mt-0.5 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                      Infrastructure Status
                    </h2>
                    <p className="mt-1 text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                      Live server configuration state from `.env`.
                    </p>
                  </div>
                  <EditorialProgressRing
                    percentage={infraPct}
                    label="Online"
                    color="#6D7A56"
                    size={72}
                  />
                </div>

                <ul className="mt-5 space-y-2.5">
                  {serviceChecks.map((svc) => (
                    <li
                      key={svc.label}
                      className="flex items-center justify-between rounded-2xl border border-[#E6D9C7] bg-white/85 px-4 py-3 text-xs dark:border-[#F2E9DC]/10 dark:bg-[#261D18]"
                    >
                      <span className="font-medium text-[#2B211C] dark:text-[#F2E9DC]">
                        {svc.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                          svc.ok
                            ? "bg-[#EBF2E6] text-[#354B2E] dark:bg-[#6D7A56]/20 dark:text-[#C8D8B8]"
                            : "bg-[#FBF2E2] text-[#8F5820] dark:bg-[#C08045]/20 dark:text-[#ECC086]"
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
          </div>
        ) : null}

        {/* ================================================================
            TAB 2: LISTING MODERATION
           ================================================================ */}
        {activeTab === "moderation" ? (
          <motion.section
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-7 rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C08045]">
                  Catalog Review
                </p>
                <h2 className="mt-0.5 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                  Listing Moderation
                </h2>
                <p className="mt-1 text-sm text-[#6E5C4F] dark:text-[#CBBBA8]">
                  Approve or reject community listings directly in Firestore.
                </p>
              </div>
              <div className="flex max-w-full flex-wrap gap-1 rounded-2xl border border-[#DFD2C0] bg-[#F2E9DC] p-1 dark:border-[#F2E9DC]/12 dark:bg-[#261D18] sm:inline-flex sm:rounded-full">
                {(["PENDING", "APPROVED", "REJECTED", "ALL"] as const).map(
                  (f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setItemFilter(f)}
                      className={`min-h-[40px] cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[34px] ${
                        itemFilter === f
                          ? "bg-[#2B211C] text-[#F2E9DC] dark:bg-[#C08045] dark:text-[#15100D]"
                          : "text-[#6E5C4F] hover:text-[#2B211C] dark:text-[#CBBBA8] dark:hover:text-[#F2E9DC]"
                      }`}
                    >
                      {f}
                    </button>
                  )
                )}
              </div>
            </div>

            {filteredItems.length > 0 ? (
              <div className="mt-5 space-y-3">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6D9C7] bg-white/85 p-4 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <ItemThumbnail
                        src={item.imageUrl}
                        alt={item.name}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/items/${item.id}`}
                          className="block break-words text-sm font-semibold text-[#2B211C] hover:text-[#C08045] hover:underline dark:text-[#F2E9DC]"
                        >
                          {item.name}
                        </Link>
                        <p className="break-words text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                          {item.ownerUsername} ·{" "}
                          {item.category.replace(/_/g, " ")} · {item.location} ·{" "}
                          <strong>{item.status}</strong>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {item.status !== "APPROVED" ? (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() =>
                            setPendingAction({
                              type: "moderate",
                              item,
                              decision: "APPROVE",
                            })
                          }
                          className="min-h-[40px] cursor-pointer rounded-full bg-[#2B211C] px-4 py-2 text-xs font-semibold text-[#F2E9DC] hover:bg-[#3E2F27] disabled:opacity-50 dark:bg-[#C08045] dark:text-[#15100D]"
                        >
                          Approve
                        </button>
                      ) : null}
                      {item.status !== "REJECTED" ? (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() =>
                            setPendingAction({
                              type: "moderate",
                              item,
                              decision: "REJECT",
                            })
                          }
                          className="min-h-[40px] cursor-pointer rounded-full border border-[#E5BCB0] bg-[#F9EAE4] px-4 py-2 text-xs font-semibold text-[#963C27] hover:bg-[#F3D8CE] disabled:opacity-50 dark:border-[#A6543A]/45 dark:bg-[#A6543A]/20 dark:text-[#F0B4A4]"
                        >
                          Reject
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-[#D6C5B0] bg-[#F5EDE1]/70 p-8 text-center text-sm text-[#6E5C4F] dark:border-[#F2E9DC]/15 dark:bg-[#261D18]/60 dark:text-[#CBBBA8]">
                No listings in the <strong>{itemFilter}</strong> queue.
              </div>
            )}
          </motion.section>
        ) : null}

        {/* ================================================================
            TAB 3: USER MANAGEMENT
           ================================================================ */}
        {activeTab === "users" ? (
          <motion.section
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-7 rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713]"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C08045]">
              Community Directory
            </p>
            <h2 className="mt-0.5 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
              Registered Members
            </h2>
            <p className="mt-1 text-sm text-[#6E5C4F] dark:text-[#CBBBA8]">
              Real Firestore user profiles. Core allowlisted administrators are
              protected from demotion, suspension, or bans.
            </p>

            {/* Grant Admin Access by Email (works even before first Google sign-in) */}
            <form
              onSubmit={handleGrantAdminByEmail}
              className="mt-5 rounded-2xl border border-[#DFD2C0] bg-white/85 p-4 dark:border-[#F2E9DC]/12 dark:bg-[#261D18]"
            >
              <label
                htmlFor="grant-admin-email"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#C08045]"
              >
                Grant Admin Access by Email
              </label>
              <p className="mt-1 text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                Pre-authorize any verified Google email as an Antlers administrator.
              </p>
              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <input
                  id="grant-admin-email"
                  name="adminEmail"
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="name@somaiya.edu or member@gmail.com"
                  className="min-h-[44px] w-full flex-1 rounded-xl border border-[#DFD2C0] bg-[#FBF7F0] px-3.5 py-2 text-sm text-[#2B211C] placeholder:text-[#8A7565] focus:border-[#C08045] focus:outline-none dark:border-[#F2E9DC]/15 dark:bg-[#1B1410] dark:text-[#F2E9DC]"
                />
                <button
                  type="submit"
                  disabled={grantingEmail || !newAdminEmail.trim()}
                  className="inline-flex min-h-[44px] w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#2B211C] px-5 py-2 text-xs font-semibold text-[#F2E9DC] transition-colors hover:bg-[#3E2F27] disabled:opacity-50 dark:bg-[#C08045] dark:text-[#15100D] sm:w-auto"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{grantingEmail ? "Granting..." : "Grant Admin"}</span>
                </button>
              </div>

              {data.adminGrants.length > 0 ? (
                <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#E6D9C7] pt-3 dark:border-[#F2E9DC]/10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5C4F] dark:text-[#CBBBA8]">
                    Granted Admins:
                  </span>
                  {data.adminGrants.map((grant) => (
                    <span
                      key={grant.email}
                      className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#BFD0B5] bg-[#EBF2E6] py-1 pl-3 pr-1.5 text-xs font-medium text-[#354B2E] dark:border-[#6D7A56]/40 dark:bg-[#6D7A56]/20 dark:text-[#C8D8B8]"
                    >
                      <span className="truncate">{grant.email}</span>
                      {grant.email !== adminEmail.trim().toLowerCase() ? (
                        <button
                          type="button"
                          disabled={busyId === grant.email}
                          onClick={() =>
                            setPendingAction({
                              type: "revokeGrant",
                              email: grant.email,
                            })
                          }
                          className="min-h-[28px] cursor-pointer rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-[#963C27] hover:bg-white dark:bg-[#1B1410]/70 dark:text-[#F0B4A4]"
                        >
                          Revoke
                        </button>
                      ) : null}
                    </span>
                  ))}
                </div>
              ) : null}
            </form>

            {data.users.length > 0 ? (
              <>
                {/* Mobile Member Cards (< 768px) */}
                <div className="mt-5 space-y-3 md:hidden">
                  {data.users.map((u) => (
                    <div
                      key={u.uid}
                      className="rounded-2xl border border-[#E6D9C7] bg-white/85 p-4 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                            {u.displayName}
                          </p>
                          <p className="break-all text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                            {u.email}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#DFD2C0] bg-[#F2E9DC] px-2.5 py-0.5 text-[11px] font-semibold text-[#2B211C] dark:border-[#F2E9DC]/15 dark:bg-[#1B1410] dark:text-[#F2E9DC]">
                          {u.status}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6D9C7] pt-3 dark:border-[#F2E9DC]/10">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.isAllowlistedAdmin
                              ? "bg-[#EBF2E6] text-[#354B2E] dark:bg-[#6D7A56]/25 dark:text-[#C8D8B8]"
                              : "bg-[#F2E9DC] text-[#5E4D41] dark:bg-[#1B1410] dark:text-[#CBBBA8]"
                          }`}
                        >
                          {u.isAllowlistedAdmin ? "ADMIN (Allowlisted)" : u.role}
                        </span>

                        {u.isAllowlistedAdmin ? (
                          <span className="text-xs text-[#8A7565]">
                            Protected
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            {u.email !== adminEmail.trim().toLowerCase() &&
                            u.status === "ACTIVE" ? (
                              u.role === "ADMIN" ? (
                                <button
                                  type="button"
                                  disabled={busyId === u.uid}
                                  onClick={() =>
                                    setPendingAction({
                                      type: "userRole",
                                      user: u,
                                      role: "USER",
                                    })
                                  }
                                  className="min-h-[44px] cursor-pointer rounded-full border border-[#DFD2C0] bg-[#FBF7F0] px-3.5 py-2 text-xs font-semibold text-[#5E4D41] dark:border-[#F2E9DC]/18 dark:bg-[#1B1410] dark:text-[#F2E9DC]"
                                >
                                  Remove Admin
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyId === u.uid}
                                  onClick={() =>
                                    setPendingAction({
                                      type: "userRole",
                                      user: u,
                                      role: "ADMIN",
                                    })
                                  }
                                  className="min-h-[44px] cursor-pointer rounded-full border border-[#BFD0B5] bg-[#EBF2E6] px-3.5 py-2 text-xs font-semibold text-[#354B2E] dark:border-[#6D7A56]/40 dark:bg-[#6D7A56]/22 dark:text-[#C8D8B8]"
                                >
                                  Make Admin
                                </button>
                              )
                            ) : null}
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
                                className="min-h-[44px] cursor-pointer rounded-full bg-[#2B211C] px-4 py-2 text-xs font-semibold text-[#F2E9DC] dark:bg-[#C08045] dark:text-[#15100D]"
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
                                  className="min-h-[44px] cursor-pointer rounded-full border border-[#E3C8A0] bg-[#FBF2E2] px-4 py-2 text-xs font-semibold text-[#8F5820] dark:border-[#C08045]/45 dark:bg-[#C08045]/18 dark:text-[#ECC086]"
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
                                  className="min-h-[44px] cursor-pointer rounded-full border border-[#E5BCB0] bg-[#F9EAE4] px-4 py-2 text-xs font-semibold text-[#963C27] dark:border-[#A6543A]/45 dark:bg-[#A6543A]/20 dark:text-[#F0B4A4]"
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
                      <tr className="border-b border-[#DFD2C0] text-xs uppercase tracking-wider text-[#6E5C4F] dark:border-[#F2E9DC]/12 dark:text-[#CBBBA8]">
                        <th className="py-3 pr-4">Member</th>
                        <th className="py-3 pr-4">Role</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6D9C7] dark:divide-[#F2E9DC]/10">
                      {data.users.map((u) => (
                        <tr key={u.uid}>
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                              {u.displayName}
                            </p>
                            <p className="text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                              {u.email}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                u.isAllowlistedAdmin
                                  ? "bg-[#EBF2E6] text-[#354B2E] dark:bg-[#6D7A56]/25 dark:text-[#C8D8B8]"
                                  : "bg-[#F2E9DC] text-[#5E4D41] dark:bg-[#261D18] dark:text-[#CBBBA8]"
                              }`}
                            >
                              {u.isAllowlistedAdmin
                                ? "ADMIN (Allowlisted)"
                                : u.role}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 text-xs font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                            {u.status}
                          </td>
                          <td className="py-3.5 text-right">
                            {u.isAllowlistedAdmin ? (
                              <span className="text-xs text-[#8A7565]">
                                Protected
                              </span>
                            ) : (
                              <div className="inline-flex flex-wrap items-center justify-end gap-2">
                                {u.email !== adminEmail.trim().toLowerCase() &&
                                u.status === "ACTIVE" ? (
                                  u.role === "ADMIN" ? (
                                    <button
                                      type="button"
                                      disabled={busyId === u.uid}
                                      onClick={() =>
                                        setPendingAction({
                                          type: "userRole",
                                          user: u,
                                          role: "USER",
                                        })
                                      }
                                      className="cursor-pointer rounded-full border border-[#DFD2C0] bg-[#FBF7F0] px-3 py-1 text-xs font-semibold text-[#5E4D41] hover:border-[#C08045] dark:border-[#F2E9DC]/18 dark:bg-[#1B1410] dark:text-[#F2E9DC]"
                                    >
                                      Remove Admin
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={busyId === u.uid}
                                      onClick={() =>
                                        setPendingAction({
                                          type: "userRole",
                                          user: u,
                                          role: "ADMIN",
                                        })
                                      }
                                      className="cursor-pointer rounded-full border border-[#BFD0B5] bg-[#EBF2E6] px-3 py-1 text-xs font-semibold text-[#354B2E] hover:bg-[#DDE9D6] dark:border-[#6D7A56]/40 dark:bg-[#6D7A56]/22 dark:text-[#C8D8B8]"
                                    >
                                      Make Admin
                                    </button>
                                  )
                                ) : null}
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
                                    className="cursor-pointer rounded-full bg-[#2B211C] px-3 py-1 text-xs font-semibold text-[#F2E9DC] dark:bg-[#C08045] dark:text-[#15100D]"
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
                                      className="cursor-pointer rounded-full border border-[#E3C8A0] bg-[#FBF2E2] px-3 py-1 text-xs font-semibold text-[#8F5820] dark:border-[#C08045]/45 dark:bg-[#C08045]/18 dark:text-[#ECC086]"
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
                                      className="cursor-pointer rounded-full border border-[#E5BCB0] bg-[#F9EAE4] px-3 py-1 text-xs font-semibold text-[#963C27] dark:border-[#A6543A]/45 dark:bg-[#A6543A]/20 dark:text-[#F0B4A4]"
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
              <div className="mt-6 rounded-2xl border border-dashed border-[#D6C5B0] bg-[#F5EDE1]/70 p-8 text-center dark:border-[#F2E9DC]/15 dark:bg-[#261D18]/60">
                <Users
                  className="mx-auto h-7 w-7 text-[#A68C75]"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                  No member profiles stored yet
                </p>
                <p className="mt-1 text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                  Member profiles are created automatically in Firestore on
                  verified Google Sign-In.
                </p>
              </div>
            )}
          </motion.section>
        ) : null}

        {/* ================================================================
            TAB 4: SWAP EVENTS MANAGEMENT
           ================================================================ */}
        {activeTab === "swaps" ? (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <section className="rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] lg:col-span-5">
              <h2 className="flex items-center gap-2 font-[family-name:var(--font-playfair)] text-xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                <Plus className="h-5 w-5 text-[#C08045]" aria-hidden="true" />
                <span>Schedule Swap Event</span>
              </h2>
              <p className="mt-1 text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                Creates a real event document in Firestore `swapEvents` that
                appears immediately on `/swap-events`.
              </p>

              <form onSubmit={handleCreateSwapEvent} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                    Event Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="e.g. Weekend Community Swap"
                    className="mt-1.5 w-full rounded-xl border border-[#DFD2C0] bg-white px-3.5 py-2.5 text-sm text-[#2B211C] focus:border-[#C08045] focus:outline-none dark:border-[#F2E9DC]/15 dark:bg-[#261D18] dark:text-[#F2E9DC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                    Description
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={eventDescription}
                    onChange={(e) => setEventDescription(e.target.value)}
                    placeholder="Describe eligibility, exchange rules, and timing..."
                    className="mt-1.5 w-full rounded-xl border border-[#DFD2C0] bg-white px-3.5 py-2.5 text-sm text-[#2B211C] focus:border-[#C08045] focus:outline-none dark:border-[#F2E9DC]/15 dark:bg-[#261D18] dark:text-[#F2E9DC]"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                      Scheduled Day
                    </label>
                    <input
                      type="text"
                      value={eventDay}
                      onChange={(e) => setEventDay(e.target.value)}
                      placeholder="Sunday 6 PM"
                      className="mt-1.5 w-full rounded-xl border border-[#DFD2C0] bg-white px-3.5 py-2 text-sm text-[#2B211C] focus:border-[#C08045] focus:outline-none dark:border-[#F2E9DC]/15 dark:bg-[#261D18] dark:text-[#F2E9DC]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                      Max Participants
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={500}
                      value={eventMax}
                      onChange={(e) => setEventMax(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#DFD2C0] bg-white px-3.5 py-2 text-sm text-[#2B211C] focus:border-[#C08045] focus:outline-none dark:border-[#F2E9DC]/15 dark:bg-[#261D18] dark:text-[#F2E9DC]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                      Location (optional)
                    </label>
                    <input
                      type="text"
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      placeholder="e.g. Community Lawn"
                      className="mt-1.5 w-full rounded-xl border border-[#DFD2C0] bg-white px-3.5 py-2 text-sm text-[#2B211C] focus:border-[#C08045] focus:outline-none dark:border-[#F2E9DC]/15 dark:bg-[#261D18] dark:text-[#F2E9DC]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                      Reg. Deadline (optional)
                    </label>
                    <input
                      type="date"
                      value={eventDeadline}
                      onChange={(e) => setEventDeadline(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#DFD2C0] bg-white px-3.5 py-2 text-sm text-[#2B211C] focus:border-[#C08045] focus:outline-none dark:border-[#F2E9DC]/15 dark:bg-[#261D18] dark:text-[#F2E9DC]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={creatingEvent}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#2B211C] px-5 py-2.5 text-sm font-semibold text-[#F2E9DC] transition-all hover:bg-[#3E2F27] active:scale-[0.98] disabled:opacity-60 dark:bg-[#C08045] dark:text-[#15100D] dark:hover:bg-[#D69658]"
                >
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {creatingEvent ? "Publishing..." : "Publish Swap Event"}
                  </span>
                </button>
              </form>
            </section>

            <section className="rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] lg:col-span-7">
              <h2 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
                Published Swap Events ({data.swapEvents.length})
              </h2>
              {data.swapEvents.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {data.swapEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-2xl border border-[#E6D9C7] bg-white/85 p-4 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                          {ev.name}
                        </p>
                        <span className="rounded-full bg-[#EBF2E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#354B2E] dark:bg-[#6D7A56]/25 dark:text-[#C8D8B8]">
                          {ev.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                        {ev.description}
                      </p>
                      <p className="mt-1.5 text-[11px] text-[#8A7565]">
                        Capacity: {ev.approvedParticipantCount}/
                        {ev.maxParticipants}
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
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      status: "REGISTRATION_OPEN",
                                    }),
                                  }
                                );
                                if (res.ok) router.refresh();
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="cursor-pointer rounded-full bg-[#2B211C] px-3 py-1 text-[11px] font-semibold text-[#F2E9DC] dark:bg-[#C08045] dark:text-[#15100D]"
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
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      status: "REGISTRATION_CLOSED",
                                    }),
                                  }
                                );
                                if (res.ok) router.refresh();
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="cursor-pointer rounded-full border border-[#DFD2C0] px-3 py-1 text-[11px] font-semibold text-[#6E5C4F] dark:border-[#F2E9DC]/15 dark:text-[#CBBBA8]"
                          >
                            Close Registration
                          </button>
                        )}
                        {ev.status !== "COMPLETED" &&
                        ev.status !== "CANCELLED" ? (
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
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      status: "COMPLETED",
                                    }),
                                  }
                                );
                                if (res.ok) router.refresh();
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="cursor-pointer rounded-full border border-[#BFD0B5] bg-[#EBF2E6] px-3 py-1 text-[11px] font-semibold text-[#354B2E] dark:border-[#6D7A56]/40 dark:bg-[#6D7A56]/20 dark:text-[#C8D8B8]"
                          >
                            Mark Completed
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => void toggleEventParticipants(ev.id)}
                          className="cursor-pointer rounded-full border border-[#DFD2C0] bg-[#F5EDE1] px-3 py-1 text-[11px] font-semibold text-[#2B211C] dark:border-[#F2E9DC]/15 dark:bg-[#1B1410] dark:text-[#F2E9DC]"
                        >
                          {expandedEventId === ev.id
                            ? "Hide Participants"
                            : "View Participants"}
                        </button>
                        <HoldToConfirmButton
                          size="sm"
                          variant="danger"
                          durationMs={1400}
                          label="Hold to Cancel Event"
                          holdingLabel="Cancelling event..."
                          loadingLabel="Cancelling..."
                          successLabel="Cancelled"
                          isLoading={busyId === ev.id}
                          onConfirm={async () => {
                            setBusyId(ev.id);
                            try {
                              const res = await fetch(
                                `/api/admin/swap-events/${encodeURIComponent(ev.id)}`,
                                {
                                  method: "PATCH",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({ status: "CANCELLED" }),
                                }
                              );
                              if (!res.ok) {
                                throw new Error("Failed to cancel swap event.");
                              }
                              router.refresh();
                            } finally {
                              setBusyId(null);
                            }
                          }}
                        />
                      </div>
                      {expandedEventId === ev.id ? (
                        <div className="mt-3 rounded-xl border border-[#E6D9C7] bg-[#FBF7F0] p-3 text-xs dark:border-[#F2E9DC]/10 dark:bg-[#1B1410]">
                          {loadingParticipants === ev.id ? (
                            <p className="text-[#6E5C4F] dark:text-[#CBBBA8]">
                              Loading registered participants...
                            </p>
                          ) : (participantsByEvent[ev.id]?.length ?? 0) > 0 ? (
                            <ul className="space-y-1.5">
                              {participantsByEvent[ev.id]!.map((p) => (
                                <li
                                  key={p.uid}
                                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6D9C7] pb-1.5 last:border-0 last:pb-0 dark:border-[#F2E9DC]/10"
                                >
                                  <span className="font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                                    {p.displayName}
                                  </span>
                                  <span className="break-all text-[#6E5C4F] dark:text-[#CBBBA8]">
                                    {p.email}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-[#6E5C4F] dark:text-[#CBBBA8]">
                              No registered participants yet.
                            </p>
                          )}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-dashed border-[#D6C5B0] bg-[#F5EDE1]/70 p-8 text-center text-sm text-[#6E5C4F] dark:border-[#F2E9DC]/15 dark:bg-[#261D18]/60 dark:text-[#CBBBA8]">
                  No swap events have been created yet. Use the form to schedule
                  the first community swap.
                </div>
              )}
            </section>
          </motion.div>
        ) : null}

        {/* ================================================================
            TAB 5: SECURITY & HEALTH
           ================================================================ */}
        {activeTab === "security" ? (
          <motion.section
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-7 rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] sm:p-8"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C08045]">
              Access Controls
            </p>
            <h2 className="mt-0.5 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#2B211C] dark:text-[#F2E9DC]">
              Administrative Security Posture
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6E5C4F] dark:text-[#CBBBA8]">
              Admin privileges are restricted strictly to verified Google
              accounts matching the centralized server-side allowlist
              (`src/lib/auth/admin-allowlist.server.ts`). Every `/admin` page
              load and `/api/admin/*` request re-verifies the HTTP-only Firebase
              session cookie on the server.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E6D9C7] bg-white/85 p-4 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]">
                <p className="text-xs font-medium text-[#6E5C4F] dark:text-[#CBBBA8]">
                  Current Verified Administrator
                </p>
                <p className="mt-1 text-sm font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                  {adminEmail}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6D9C7] bg-white/85 p-4 dark:border-[#F2E9DC]/10 dark:bg-[#261D18]">
                <p className="text-xs font-medium text-[#6E5C4F] dark:text-[#CBBBA8]">
                  Session Verification
                </p>
                <p className="mt-1 text-sm font-semibold text-[#465736] dark:text-[#C8D8B8]">
                  HTTP-only Firebase Session Cookie (Server-Verified)
                </p>
              </div>
            </div>
          </motion.section>
        ) : null}
      </div>

      {/* Confirmation Modal for Sensitive Admin Actions */}
      {pendingAction ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-confirm-title"
          onClick={() => busyId === null && setPendingAction(null)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#15100D]/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[28px] border border-[#DFD2C0] bg-[#FBF7F0] p-6 shadow-2xl dark:border-[#F2E9DC]/15 dark:bg-[#1F1713]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBF2E2] text-[#C08045] dark:bg-[#C08045]/20 dark:text-[#E5AA6B]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3
                id="admin-confirm-title"
                className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#2B211C] dark:text-[#F2E9DC]"
              >
                Confirm Action
              </h3>
            </div>

            {pendingAction.type === "moderate" ? (
              <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[#E6D9C7] bg-white/85 p-3 dark:border-[#F2E9DC]/12 dark:bg-[#261D18]">
                <ItemThumbnail
                  src={pendingAction.item.imageUrl}
                  alt={pendingAction.item.name}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                    {pendingAction.item.name}
                  </p>
                  <p className="truncate text-xs text-[#6E5C4F] dark:text-[#CBBBA8]">
                    {pendingAction.item.ownerUsername} · {pendingAction.item.location}
                  </p>
                </div>
              </div>
            ) : null}

            <p className="mt-3 break-words text-sm text-[#6E5C4F] dark:text-[#CBBBA8]">
              {pendingAction.type === "moderate"
                ? `Are you sure you want to ${pendingAction.decision.toLowerCase()} "${pendingAction.item.name}"?`
                : pendingAction.type === "userStatus"
                  ? `Are you sure you want to set ${pendingAction.user.email} to ${pendingAction.status}?`
                  : pendingAction.type === "userRole"
                    ? pendingAction.role === "ADMIN"
                      ? `Grant full Antlers Administrator access to ${pendingAction.user.email}?`
                      : `Remove Administrator access from ${pendingAction.user.email}?`
                    : `Remove Administrator access from ${pendingAction.email}?`}
            </p>

            {pendingAction.type === "moderate" &&
            pendingAction.decision === "REJECT" ? (
              <div className="mt-4">
                <label className="block text-xs font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                  Rejection Reason (optional)
                </label>
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Photo unclear or missing item details"
                  className="mt-1.5 w-full rounded-xl border border-[#DFD2C0] bg-white px-3 py-2 text-sm text-[#2B211C] dark:border-[#F2E9DC]/15 dark:bg-[#261D18] dark:text-[#F2E9DC]"
                />
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="min-h-[44px] cursor-pointer rounded-full border border-[#DFD2C0] px-4 py-2 text-xs font-semibold text-[#2B211C] hover:bg-[#F2E9DC] dark:border-[#F2E9DC]/15 dark:text-[#F2E9DC] dark:hover:bg-[#261D18]"
              >
                Cancel
              </button>
              {(pendingAction.type === "moderate" &&
                pendingAction.decision === "REJECT") ||
              (pendingAction.type === "userStatus" &&
                (pendingAction.status === "SUSPENDED" ||
                  pendingAction.status === "BANNED")) ||
              pendingAction.type === "userRole" ||
              pendingAction.type === "revokeGrant" ? (
                <HoldToConfirmButton
                  variant={
                    pendingAction.type === "userRole" &&
                    pendingAction.role === "ADMIN"
                      ? "espresso"
                      : "danger"
                  }
                  durationMs={1400}
                  label={
                    pendingAction.type === "moderate"
                      ? "Hold to Reject"
                      : pendingAction.type === "userStatus"
                        ? pendingAction.status === "BANNED"
                          ? "Hold to Ban Member"
                          : "Hold to Suspend Member"
                        : pendingAction.type === "userRole"
                          ? pendingAction.role === "ADMIN"
                            ? "Hold to Grant Admin"
                            : "Hold to Remove Admin"
                          : "Hold to Revoke Admin"
                  }
                  holdingLabel="Keep holding..."
                  loadingLabel="Applying..."
                  successLabel="Updated"
                  isLoading={busyId !== null}
                  onConfirm={executePendingAction}
                />
              ) : (
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => void executePendingAction()}
                  className="min-h-[44px] cursor-pointer rounded-full bg-[#2B211C] px-5 py-2 text-xs font-semibold text-[#F2E9DC] hover:bg-[#3E2F27] disabled:opacity-60 dark:bg-[#C08045] dark:text-[#15100D]"
                >
                  {busyId ? "Applying..." : "Confirm"}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
