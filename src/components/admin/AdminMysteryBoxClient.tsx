"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Gift,
  Lock,
  MapPin,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { HoldToConfirmButton } from "@/components/ui/HoldToConfirmButton";
import type {
  MysteryBoxAllocation,
  MysteryBoxContribution,
  MysteryBoxExceptionType,
  MysteryBoxExchange,
  MysteryBoxParticipant,
  MysteryBoxRound,
  MysteryBoxRoundStatus,
} from "@/types/mystery-box";

interface AuditLogEntry {
  id: string;
  action: string;
  actorUid?: string;
  targetUid?: string;
  exchangeId?: string;
  anonymousCode?: string;
  exceptionType?: string;
  notes?: string;
  createdAt?: string;
  eligibleCount?: number;
}

interface EligibilitySummary {
  registeredCount: number;
  approvedContributionCount: number;
  eligibleCount: number;
  excluded: Array<{ uid: string; displayName: string; reason: string }>;
}

interface RoundDetailsPayload {
  round: MysteryBoxRound;
  participants: MysteryBoxParticipant[];
  contributions: MysteryBoxContribution[];
  allocations: MysteryBoxAllocation[];
  exchanges: MysteryBoxExchange[];
  auditLogs: AuditLogEntry[];
  eligibility: EligibilitySummary;
}

type AdminTab = "moderation" | "allocation" | "meetup" | "audit";

const EXCEPTION_OPTIONS: Array<{ value: MysteryBoxExceptionType; label: string }> = [
  { value: "CONTRIBUTOR_NO_SHOW", label: "Contributor No-Show" },
  { value: "RECIPIENT_NO_SHOW", label: "Recipient No-Show" },
  { value: "ITEM_MISSING", label: "Item Missing" },
  { value: "ITEM_DAMAGED", label: "Item Damaged" },
  { value: "ITEM_MISMATCH", label: "Item Mismatch" },
  { value: "INCORRECT_DISTRIBUTION", label: "Incorrect Distribution" },
  { value: "RECIPIENT_REFUSED", label: "Recipient Refused" },
  { value: "CHECKIN_CORRECTION", label: "Check-In Correction" },
];

const STATUS_BADGE: Record<MysteryBoxRoundStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
  REGISTRATION_OPEN: "bg-emerald-50 text-emerald-800 border-emerald-200",
  CONTRIBUTION_CLOSED: "bg-amber-50 text-amber-800 border-amber-200",
  ALLOCATED: "bg-purple-50 text-purple-800 border-purple-200",
  MEETUP_ACTIVE: "bg-rose-50 text-rose-800 border-rose-200",
  COMPLETED: "bg-stone-100 text-stone-700 border-stone-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
};

interface Props {
  initialRounds: MysteryBoxRound[];
  adminEmail: string;
}

export function AdminMysteryBoxClient({ initialRounds, adminEmail }: Props) {
  const [rounds, setRounds] = useState<MysteryBoxRound[]>(initialRounds);
  const [selectedRoundId, setSelectedRoundId] = useState<string>(
    initialRounds[0]?.id ?? ""
  );
  const [details, setDetails] = useState<RoundDetailsPayload | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("moderation");
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Create Round form state
  const [showCreateForm, setShowCreateForm] = useState(initialRounds.length === 0);
  const [creating, setCreating] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formRegCloses, setFormRegCloses] = useState("");
  const [formContribDeadline, setFormContribDeadline] = useState("");
  const [formMeetupDate, setFormMeetupDate] = useState("");
  const [formMeetupLocation, setFormMeetupLocation] = useState("");
  const [formMeetupVenueDetails, setFormMeetupVenueDetails] = useState("");
  const [formMaxParticipants, setFormMaxParticipants] = useState(40);
  const [formRules, setFormRules] = useState("");
  const [formInitialStatus, setFormInitialStatus] = useState<
    "DRAFT" | "REGISTRATION_OPEN"
  >("REGISTRATION_OPEN");

  // Action states
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});
  const [confirmAllocate, setConfirmAllocate] = useState(false);
  const [meetupQuery, setMeetupQuery] = useState("");
  const [exceptionDraft, setExceptionDraft] = useState<{
    exchangeId: string;
    type: MysteryBoxExceptionType;
    notes: string;
  } | null>(null);

  const loadDetails = useCallback(async (roundId: string) => {
    if (!roundId) {
      setDetails(null);
      return;
    }
    setLoadingDetails(true);
    try {
      const res = await fetch(`/api/admin/mystery-box/rounds/${roundId}/details`, {
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: RoundDetailsPayload;
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error?.message || "Failed to load round details.");
      }
      setDetails(json.data);
      setRounds((prev) =>
        prev.map((r) => (r.id === roundId ? json.data!.round : r))
      );
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Unable to load round details.",
      });
    } finally {
      setLoadingDetails(false);
    }
  }, []);

  useEffect(() => {
    if (selectedRoundId) {
      void loadDetails(selectedRoundId);
    }
  }, [selectedRoundId, loadDetails]);

  const handleCreateRound = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    setCreating(true);
    try {
      const res = await fetch("/api/admin/mystery-box/rounds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formTitle,
          description: formDescription,
          status: formInitialStatus,
          registrationClosesAt: formRegCloses,
          contributionDeadline: formContribDeadline,
          meetupDate: formMeetupDate,
          meetupLocation: formMeetupLocation,
          meetupVenueDetails: formMeetupVenueDetails || undefined,
          maxParticipants: Number(formMaxParticipants) || 40,
          rules: formRules || undefined,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: MysteryBoxRound;
        message?: string;
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error?.message || "Failed to create round.");
      }
      const created = json.data;
      setRounds((prev) => [created, ...prev]);
      setSelectedRoundId(created.id);
      setShowCreateForm(false);
      setFormTitle("");
      setFormDescription("");
      setFormRegCloses("");
      setFormContribDeadline("");
      setFormMeetupDate("");
      setFormMeetupLocation("");
      setFormMeetupVenueDetails("");
      setFormRules("");
      setBanner({ type: "success", text: `Created "${created.title}".` });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Could not create round.",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleStatusUpdate = async (
    nextStatus: Exclude<MysteryBoxRoundStatus, "ALLOCATED">
  ) => {
    if (!selectedRoundId) return;
    setBanner(null);
    setBusyId(`status:${nextStatus}`);
    try {
      const res = await fetch(`/api/admin/mystery-box/rounds/${selectedRoundId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = (await res.json()) as {
        success: boolean;
        message?: string;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Status update failed.");
      }
      setBanner({
        type: "success",
        text: `Round status updated to ${nextStatus.replaceAll("_", " ")}.`,
      });
      await loadDetails(selectedRoundId);
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Status update failed.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleModerate = async (
    contributionId: string,
    decision: "APPROVE" | "REJECT"
  ) => {
    setBanner(null);
    const notes = rejectNotes[contributionId]?.trim() || "";
    if (decision === "REJECT" && notes.length < 3) {
      setBanner({
        type: "error",
        text: "Please enter a brief moderation note explaining why the contribution is rejected.",
      });
      return;
    }
    setBusyId(`mod:${contributionId}`);
    try {
      const res = await fetch(
        `/api/admin/mystery-box/contributions/${contributionId}/moderate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, moderationNotes: notes || undefined }),
        }
      );
      const json = (await res.json()) as {
        success: boolean;
        message?: string;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Moderation failed.");
      }
      setBanner({
        type: "success",
        text:
          decision === "APPROVE"
            ? "Contribution approved and contributor notified."
            : "Contribution rejected and contributor notified.",
      });
      if (selectedRoundId) await loadDetails(selectedRoundId);
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Moderation failed.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRunAllocation = async () => {
    if (!selectedRoundId) return;
    setBanner(null);
    setBusyId("allocate");
    try {
      const res = await fetch(
        `/api/admin/mystery-box/rounds/${selectedRoundId}/allocate`,
        { method: "POST" }
      );
      const json = (await res.json()) as {
        success: boolean;
        message?: string;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Allocation failed.");
      }
      setConfirmAllocate(false);
      setBanner({
        type: "success",
        text: json.message || "Random allocation locked and participants notified!",
      });
      await loadDetails(selectedRoundId);
      setActiveTab("meetup");
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Allocation failed.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleMeetupAction = async (payload: {
    action: "CHECK_IN" | "COLLECT_ITEM" | "DISTRIBUTE_ITEM" | "MARK_EXCEPTION";
    targetUid?: string;
    exchangeId?: string;
    exceptionType?: MysteryBoxExceptionType;
    notes?: string;
  }) => {
    if (!selectedRoundId) return;
    setBanner(null);
    setBusyId(`meetup:${payload.exchangeId ?? payload.targetUid ?? payload.action}`);
    try {
      const res = await fetch(
        `/api/admin/mystery-box/rounds/${selectedRoundId}/meetup`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = (await res.json()) as {
        success: boolean;
        message?: string;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Meetup action failed.");
      }
      setExceptionDraft(null);
      setBanner({
        type: "success",
        text: json.message || "Meetup record updated.",
      });
      await loadDetails(selectedRoundId);
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Meetup action failed.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const participantByUid = useMemo(() => {
    const map = new Map<string, MysteryBoxParticipant>();
    for (const p of details?.participants ?? []) {
      map.set(p.uid, p);
    }
    return map;
  }, [details]);

  const contributionById = useMemo(() => {
    const map = new Map<string, MysteryBoxContribution>();
    for (const c of details?.contributions ?? []) {
      map.set(c.id, c);
    }
    return map;
  }, [details]);

  const filteredExchanges = useMemo(() => {
    const list = details?.exchanges ?? [];
    const q = meetupQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((ex) => {
      const contrib = contributionById.get(ex.contributionId);
      const contributor = participantByUid.get(ex.contributorUid);
      const recipient = participantByUid.get(ex.recipientUid);
      return (
        ex.anonymousCode.toLowerCase().includes(q) ||
        ex.status.toLowerCase().includes(q) ||
        (contrib?.itemName ?? "").toLowerCase().includes(q) ||
        (contributor?.displayName ?? "").toLowerCase().includes(q) ||
        (recipient?.displayName ?? "").toLowerCase().includes(q)
      );
    });
  }, [details, meetupQuery, contributionById, participantByUid]);

  const pendingContribCount = (details?.contributions ?? []).filter(
    (c) => c.status === "PENDING"
  ).length;

  return (
    <div className="antlers-workspace min-h-screen px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top bar */}
        <div className="flex flex-col gap-4 rounded-2xl border border-[#e7dfd3] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#7c5c3d]">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 hover:text-[#1f1a16]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Admin Console
              </Link>
              <span>/</span>
              <span>Mystery Box Operations</span>
            </div>
            <h1 className="mt-1 font-serif text-2xl font-semibold text-[#1f1a16] sm:text-3xl">
              Mystery Box Admin Console
            </h1>
            <p className="mt-1 text-sm text-[#5c534a]">
              Manage rounds, moderate contributions, lock CSPRNG allocations, and run physical meetup check-ins. Signed in as{" "}
              <span className="font-medium text-[#1f1a16]">{adminEmail}</span>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/games/mystery-box"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2 text-xs font-medium text-[#2c2520] hover:bg-[#f1e9dc]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#8c6239]" />
              Public Mystery Box
            </Link>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#241428] px-4 py-2 text-xs font-semibold text-[#f7e7c8] hover:bg-[#341c3a]"
            >
              <Plus className="h-4 w-4" />
              {showCreateForm ? "Hide Create Form" : "New Round"}
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {banner && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              banner.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-900"
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Create Round Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateRound}
            className="rounded-2xl border border-[#dfd5c7] bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="mb-4 flex items-center gap-2">
              <Gift className="h-5 w-5 text-[#7c5c3d]" />
              <h2 className="font-serif text-xl font-semibold text-[#1f1a16]">
                Create Mystery Box Round
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5c534a]">
                  Round Title *
                </label>
                <input
                  required
                  minLength={3}
                  maxLength={120}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g., Winter Twilight Mystery Box — Edition 1"
                  className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2.5 text-sm text-[#1f1a16] focus:border-[#7c5c3d] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5c534a]">
                  Description *
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Describe the theme, what thoughtful items fit well, and the meetup vibe."
                  className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2.5 text-sm text-[#1f1a16] focus:border-[#7c5c3d] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5c534a]">
                  Registration Closes *
                </label>
                <input
                  required
                  type="datetime-local"
                  value={formRegCloses}
                  onChange={(e) => setFormRegCloses(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2.5 text-sm text-[#1f1a16]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5c534a]">
                  Contribution Deadline *
                </label>
                <input
                  required
                  type="datetime-local"
                  value={formContribDeadline}
                  onChange={(e) => setFormContribDeadline(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2.5 text-sm text-[#1f1a16]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5c534a]">
                  Meetup Date & Time *
                </label>
                <input
                  required
                  type="text"
                  value={formMeetupDate}
                  onChange={(e) => setFormMeetupDate(e.target.value)}
                  placeholder="e.g., Sunday, 18 Jan · 4:00 PM"
                  className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2.5 text-sm text-[#1f1a16]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5c534a]">
                  Meetup Location *
                </label>
                <input
                  required
                  type="text"
                  value={formMeetupLocation}
                  onChange={(e) => setFormMeetupLocation(e.target.value)}
                  placeholder="e.g., Courtyard Pavilion, Sector 17"
                  className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2.5 text-sm text-[#1f1a16]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5c534a]">
                  Max Participants
                </label>
                <input
                  type="number"
                  min={2}
                  max={240}
                  value={formMaxParticipants}
                  onChange={(e) => setFormMaxParticipants(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2.5 text-sm text-[#1f1a16]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5c534a]">
                  Initial Status
                </label>
                <select
                  value={formInitialStatus}
                  onChange={(e) =>
                    setFormInitialStatus(
                      e.target.value as "DRAFT" | "REGISTRATION_OPEN"
                    )
                  }
                  className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2.5 text-sm text-[#1f1a16]"
                >
                  <option value="REGISTRATION_OPEN">
                    Publish Immediately (Registration Open)
                  </option>
                  <option value="DRAFT">Save as Draft (Hidden)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5c534a]">
                  Venue Check-In Instructions (Optional)
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={formMeetupVenueDetails}
                  onChange={(e) => setFormMeetupVenueDetails(e.target.value)}
                  placeholder="e.g., Bring your wrapped item to the Antlers desk near the main lawn."
                  className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2.5 text-sm text-[#1f1a16]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#5c534a]">
                  Round Rules & Quality Guidelines (Optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={1200}
                  value={formRules}
                  onChange={(e) => setFormRules(e.target.value)}
                  placeholder="Clean, functional items you'd be genuinely excited to receive. No expired or broken items."
                  className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2.5 text-sm text-[#1f1a16]"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="min-h-[40px] rounded-xl border border-[#dfd5c7] px-4 py-2 text-xs font-medium text-[#5c534a] hover:bg-[#faf7f2]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="min-h-[40px] rounded-xl bg-[#241428] px-5 py-2 text-xs font-semibold text-[#f7e7c8] hover:bg-[#341c3a] disabled:opacity-60"
              >
                {creating ? "Creating..." : "Create Round"}
              </button>
            </div>
          </form>
        )}

        {/* Round Selector */}
        {rounds.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d9cbb8] bg-white p-10 text-center">
            <Gift className="mx-auto h-10 w-10 text-[#9c7a54]" />
            <h2 className="mt-3 font-serif text-xl font-semibold text-[#1f1a16]">
              No Mystery Box Rounds Yet
            </h2>
            <p className="mt-1 text-sm text-[#5c534a]">
              Create your first round above to open registrations and start curating community gifts.
            </p>
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-[#e7dfd3] bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <label
                    htmlFor="round-select"
                    className="text-xs font-semibold uppercase tracking-wide text-[#5c534a]"
                  >
                    Active Round:
                  </label>
                  <select
                    id="round-select"
                    value={selectedRoundId}
                    onChange={(e) => setSelectedRoundId(e.target.value)}
                    className="min-h-[40px] flex-1 rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3 py-2 text-sm font-medium text-[#1f1a16] sm:max-w-md"
                  >
                    {rounds.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.status.replaceAll("_", " ")})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => selectedRoundId && void loadDetails(selectedRoundId)}
                  disabled={loadingDetails}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3.5 py-2 text-xs font-medium text-[#2c2520] hover:bg-[#f1e9dc]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingDetails ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
              </div>
            </div>

            {details && (
              <div className="space-y-6">
                {/* Round Overview & Lifecycle Controls */}
                <div className="rounded-2xl border border-[#e7dfd3] bg-white p-5 shadow-sm">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            STATUS_BADGE[details.round.status]
                          }`}
                        >
                          {details.round.status.replaceAll("_", " ")}
                        </span>
                        {details.round.allocationLocked && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-800">
                            <Lock className="h-3 w-3" />
                            Allocation Locked
                          </span>
                        )}
                      </div>
                      <h2 className="font-serif text-xl font-semibold text-[#1f1a16]">
                        {details.round.title}
                      </h2>
                      <div className="flex flex-wrap gap-4 text-xs text-[#5c534a]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {details.round.meetupDate}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {details.round.meetupLocation}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {details.eligibility.registeredCount} /{" "}
                          {details.round.maxParticipants} registered
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <PackageCheck className="h-3.5 w-3.5" />
                          {details.eligibility.approvedContributionCount} approved gifts
                        </span>
                      </div>
                    </div>

                    {/* Lifecycle buttons */}
                    <div className="flex flex-wrap gap-2">
                      {details.round.status === "DRAFT" && (
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleStatusUpdate("REGISTRATION_OPEN")}
                          className="min-h-[38px] rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          Open Registration
                        </button>
                      )}
                      {details.round.status === "REGISTRATION_OPEN" && (
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleStatusUpdate("CONTRIBUTION_CLOSED")}
                          className="min-h-[38px] rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                        >
                          Close Contributions
                        </button>
                      )}
                      {details.round.status === "ALLOCATED" && (
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleStatusUpdate("MEETUP_ACTIVE")}
                          className="min-h-[38px] rounded-xl bg-[#241428] px-3.5 py-2 text-xs font-semibold text-[#f7e7c8] hover:bg-[#361f3d] disabled:opacity-50"
                        >
                          Start Meetup Desk
                        </button>
                      )}
                      {(details.round.status === "ALLOCATED" ||
                        details.round.status === "MEETUP_ACTIVE") && (
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleStatusUpdate("COMPLETED")}
                          className="min-h-[38px] rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
                        >
                          Mark Round Completed
                        </button>
                      )}
                      {details.round.status !== "COMPLETED" &&
                        details.round.status !== "CANCELLED" && (
                          <HoldToConfirmButton
                            size="sm"
                            variant="danger"
                            durationMs={1400}
                            label="Hold to Cancel Round"
                            holdingLabel="Cancelling round..."
                            loadingLabel="Cancelling..."
                            successLabel="Round Cancelled"
                            disabled={busyId !== null}
                            isLoading={busyId === "status:CANCELLED"}
                            onConfirm={() => handleStatusUpdate("CANCELLED")}
                          />
                        )}
                    </div>
                  </div>
                </div>

                {/* Sub-navigation Tabs */}
                <div className="flex flex-wrap gap-2 border-b border-[#e7dfd3] pb-3">
                  {(
                    [
                      {
                        id: "moderation",
                        label: `Moderation (${details.contributions.length})`,
                        badge: pendingContribCount > 0 ? `${pendingContribCount} pending` : null,
                      },
                      {
                        id: "allocation",
                        label: `Allocation (${details.eligibility.eligibleCount} eligible)`,
                        badge: details.round.allocationLocked ? "Locked" : null,
                      },
                      {
                        id: "meetup",
                        label: `Meetup Desk (${details.exchanges.length})`,
                        badge: null,
                      },
                      {
                        id: "audit",
                        label: `Audit Log (${details.auditLogs.length})`,
                        badge: null,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                        activeTab === tab.id
                          ? "bg-[#241428] text-[#f7e7c8]"
                          : "border border-[#e7dfd3] bg-white text-[#4f463d] hover:bg-[#f5efe6]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.badge && (
                        <span className="rounded-full bg-[#e6c48c]/25 px-2 py-0.5 text-[10px] font-bold">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* TAB 1: MODERATION */}
                {activeTab === "moderation" && (
                  <div className="space-y-4">
                    {details.contributions.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#d9cbb8] bg-white p-8 text-center text-sm text-[#5c534a]">
                        No gift contributions have been submitted for this round yet.
                      </div>
                    ) : (
                      details.contributions.map((c) => (
                        <div
                          key={c.id}
                          className="flex flex-col gap-4 rounded-2xl border border-[#e7dfd3] bg-white p-4 shadow-sm sm:flex-row sm:p-5"
                        >
                          <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-[#f3ece2] sm:h-28 sm:w-28">
                            {c.images[0]?.secureUrl ? (
                              <Image
                                src={c.images[0].secureUrl}
                                alt={c.itemName}
                                fill
                                sizes="112px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[#9c8c7c]">
                                <Gift className="h-7 w-7" />
                              </div>
                            )}
                          </div>

                          <div className="flex-1 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h3 className="font-serif text-lg font-semibold text-[#1f1a16]">
                                  {c.itemName}
                                </h3>
                                <p className="text-xs text-[#6a6056]">
                                  By {c.contributorName} ({c.contributorEmail}) ·{" "}
                                  {c.category} · Condition: {c.condition}
                                </p>
                              </div>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  c.status === "APPROVED"
                                    ? "bg-emerald-50 text-emerald-800"
                                    : c.status === "REJECTED"
                                      ? "bg-red-50 text-red-700"
                                      : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {c.status}
                              </span>
                            </div>

                            <p className="text-sm text-[#3c352f]">{c.description}</p>
                            {c.adminNotes && (
                              <p className="rounded-lg bg-[#faf7f2] px-3 py-2 text-xs text-[#5c534a]">
                                <span className="font-semibold">Contributor note:</span>{" "}
                                {c.adminNotes}
                              </p>
                            )}
                            {c.moderationNotes && (
                              <p className="text-xs text-[#7c5c3d]">
                                Moderation note: {c.moderationNotes}
                              </p>
                            )}

                            {!details.round.allocationLocked && (
                              <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center">
                                <input
                                  type="text"
                                  value={rejectNotes[c.id] ?? ""}
                                  onChange={(e) =>
                                    setRejectNotes((prev) => ({
                                      ...prev,
                                      [c.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Optional approval note or required rejection reason..."
                                  className="min-h-[38px] flex-1 rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3 py-1.5 text-xs text-[#1f1a16]"
                                />
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={busyId !== null}
                                    onClick={() => handleModerate(c.id, "APPROVE")}
                                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyId !== null}
                                    onClick={() => handleModerate(c.id, "REJECT")}
                                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    Reject
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* TAB 2: ALLOCATION */}
                {activeTab === "allocation" && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="rounded-2xl border border-[#e7dfd3] bg-white p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#6a6056]">
                          Registered Participants
                        </p>
                        <p className="mt-1 font-serif text-3xl font-semibold text-[#1f1a16]">
                          {details.eligibility.registeredCount}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#e7dfd3] bg-white p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#6a6056]">
                          Approved Contributions
                        </p>
                        <p className="mt-1 font-serif text-3xl font-semibold text-emerald-700">
                          {details.eligibility.approvedContributionCount}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#e7dfd3] bg-white p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#6a6056]">
                          Eligible for Derangement
                        </p>
                        <p className="mt-1 font-serif text-3xl font-semibold text-[#4a1c40]">
                          {details.eligibility.eligibleCount}
                        </p>
                      </div>
                    </div>

                    {details.eligibility.excluded.length > 0 && (
                      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                          <AlertTriangle className="h-4 w-4" />
                          Excluded from Allocation ({details.eligibility.excluded.length})
                        </h3>
                        <ul className="mt-2 space-y-1 text-xs text-amber-900/90">
                          {details.eligibility.excluded.map((ex) => (
                            <li key={ex.uid}>
                              <span className="font-semibold">{ex.displayName}:</span>{" "}
                              {ex.reason}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {details.round.allocationLocked ? (
                      <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-5">
                        <div className="flex items-center gap-2 text-purple-900">
                          <ShieldCheck className="h-5 w-5" />
                          <h3 className="font-serif text-lg font-semibold">
                            Allocation Permanently Locked
                          </h3>
                        </div>
                        <p className="mt-1 text-sm text-purple-900/80">
                          {details.allocations.length} cryptographically random derangement pairs were locked on{" "}
                          {details.round.allocatedAt
                            ? new Date(details.round.allocatedAt).toLocaleString()
                            : "record"}
                          . Rerolls are disabled to guarantee fairness.
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-[#dfd5c7] bg-white p-5">
                        <h3 className="font-serif text-lg font-semibold text-[#1f1a16]">
                          Run CSPRNG Random Allocation
                        </h3>
                        <p className="mt-1 text-sm text-[#5c534a]">
                          Generates a uniformly random CSPRNG derangement using Node{" "}
                          <code>crypto.randomInt</code> across all valid derangements:
                          zero self-assignments, strict 1-to-1 bijection, opaque
                          anonymous codes, and permanent atomic lock.
                        </p>

                        {details.eligibility.eligibleCount < 2 ? (
                          <p className="mt-3 text-xs font-semibold text-red-700">
                            At least 2 eligible participants with approved contributions are required before allocating.
                          </p>
                        ) : !confirmAllocate ? (
                          <button
                            type="button"
                            onClick={() => setConfirmAllocate(true)}
                            className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#241428] px-5 py-2.5 text-xs font-semibold text-[#f7e7c8] hover:bg-[#361f3d]"
                          >
                            <Sparkles className="h-4 w-4" />
                            Generate & Lock Random Allocation
                          </button>
                        ) : (
                          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
                            <p className="text-xs font-semibold text-amber-950">
                              Confirm permanent allocation for{" "}
                              {details.eligibility.eligibleCount} eligible participants?
                              This cannot be rerolled and will immediately notify every participant that their Mystery Box is ready to reveal.
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <HoldToConfirmButton
                                size="sm"
                                variant="espresso"
                                durationMs={1600}
                                label="Hold to Lock Allocation Permanently"
                                holdingLabel="Keep holding to lock..."
                                loadingLabel="Locking Allocation..."
                                successLabel="Allocation Locked"
                                disabled={busyId === "allocate"}
                                isLoading={busyId === "allocate"}
                                onConfirm={handleRunAllocation}
                              />
                              <button
                                type="button"
                                onClick={() => setConfirmAllocate(false)}
                                className="min-h-[40px] rounded-xl border border-[#dfd5c7] bg-white px-4 py-2 text-xs font-medium text-[#5c534a]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: MEETUP DESK */}
                {activeTab === "meetup" && (
                  <div className="space-y-5">
                    {/* Participant Check-In strip */}
                    <div className="rounded-2xl border border-[#e7dfd3] bg-white p-4 sm:p-5">
                      <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#1f1a16]">
                        <ClipboardCheck className="h-5 w-5 text-[#7c5c3d]" />
                        Venue Check-In ({details.participants.filter((p) => p.checkedInAt).length} /{" "}
                        {details.participants.filter((p) => p.status === "REGISTERED").length})
                      </h3>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {details.participants
                          .filter((p) => p.status === "REGISTERED")
                          .map((p) => (
                            <div
                              key={p.uid}
                              className="flex items-center justify-between gap-2 rounded-xl border border-[#ebe3d7] bg-[#faf7f2] px-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#1f1a16]">
                                  {p.displayName}
                                </p>
                                <p className="truncate text-[11px] text-[#6a6056]">
                                  {p.checkedInAt
                                    ? `Checked in ${new Date(p.checkedInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                                    : "Not checked in"}
                                </p>
                              </div>
                              {p.checkedInAt ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyId !== null}
                                  onClick={() =>
                                    handleMeetupAction({
                                      action: "CHECK_IN",
                                      targetUid: p.uid,
                                    })
                                  }
                                  className="min-h-[34px] shrink-0 rounded-lg bg-[#241428] px-3 py-1 text-[11px] font-semibold text-[#f7e7c8] hover:bg-[#361f3d] disabled:opacity-50"
                                >
                                  Check In
                                </button>
                              )}
                            </div>
                          ))}
                      </div>
                    </div>

                    {/* Exchange Desk */}
                    <div className="rounded-2xl border border-[#e7dfd3] bg-white p-4 sm:p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <h3 className="font-serif text-lg font-semibold text-[#1f1a16]">
                          Gift Collection & Distribution
                        </h3>
                        <div className="relative w-full sm:w-72">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c7e70]" />
                          <input
                            type="text"
                            value={meetupQuery}
                            onChange={(e) => setMeetupQuery(e.target.value)}
                            placeholder="Search code, item, or member..."
                            className="min-h-[38px] w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] pl-9 pr-3 text-xs text-[#1f1a16]"
                          />
                        </div>
                      </div>

                      {filteredExchanges.length === 0 ? (
                        <p className="mt-4 text-sm text-[#6a6056]">
                          {details.round.allocationLocked
                            ? "No exchange records match your search."
                            : "Run random allocation first to populate the meetup exchange desk."}
                        </p>
                      ) : (
                        <div className="mt-4 space-y-3">
                          {filteredExchanges.map((ex) => {
                            const contrib = contributionById.get(ex.contributionId);
                            const contributor = participantByUid.get(ex.contributorUid);
                            const recipient = participantByUid.get(ex.recipientUid);
                            const isExceptionOpen =
                              exceptionDraft?.exchangeId === ex.id;

                            return (
                              <div
                                key={ex.id}
                                className="rounded-xl border border-[#e7dfd3] bg-[#faf7f2] p-4"
                              >
                                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="rounded-lg bg-[#241428] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-[#f7e7c8]">
                                        {ex.anonymousCode}
                                      </span>
                                      <span className="rounded-full border border-[#d9cbb8] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#3c352f]">
                                        {ex.status.replaceAll("_", " ")}
                                      </span>
                                    </div>
                                    <p className="text-sm font-semibold text-[#1f1a16]">
                                      {contrib?.itemName ?? "Contributed Item"}
                                    </p>
                                    <p className="text-xs text-[#5c534a]">
                                      Contributor:{" "}
                                      <span className="font-medium text-[#1f1a16]">
                                        {contributor?.displayName ?? ex.contributorUid}
                                      </span>{" "}
                                      → Recipient:{" "}
                                      <span className="font-medium text-[#1f1a16]">
                                        {recipient?.displayName ?? ex.recipientUid}
                                      </span>
                                    </p>
                                    {ex.exceptionType && (
                                      <p className="text-xs font-medium text-red-700">
                                        Exception: {ex.exceptionType.replaceAll("_", " ")}
                                        {ex.exceptionNotes ? ` — ${ex.exceptionNotes}` : ""}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap gap-2">
                                    {ex.status === "AWAITING_COLLECTION" && (
                                      <button
                                        type="button"
                                        disabled={busyId !== null}
                                        onClick={() =>
                                          handleMeetupAction({
                                            action: "COLLECT_ITEM",
                                            exchangeId: ex.id,
                                          })
                                        }
                                        className="min-h-[38px] rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                                      >
                                        Collect & Tag Item
                                      </button>
                                    )}
                                    {ex.status === "ITEM_COLLECTED" && (
                                      <button
                                        type="button"
                                        disabled={busyId !== null}
                                        onClick={() =>
                                          handleMeetupAction({
                                            action: "DISTRIBUTE_ITEM",
                                            exchangeId: ex.id,
                                          })
                                        }
                                        className="min-h-[38px] rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                                      >
                                        Distribute to Recipient
                                      </button>
                                    )}
                                    {ex.status !== "COMPLETED" && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExceptionDraft(
                                            isExceptionOpen
                                              ? null
                                              : {
                                                  exchangeId: ex.id,
                                                  type: "CONTRIBUTOR_NO_SHOW",
                                                  notes: "",
                                                }
                                          )
                                        }
                                        className="min-h-[38px] rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                                      >
                                        {isExceptionOpen ? "Close Exception" : "Log Exception"}
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {isExceptionOpen && exceptionDraft && (
                                  <div className="mt-3 grid gap-2 rounded-xl border border-red-200 bg-white p-3 sm:grid-cols-3">
                                    <select
                                      value={exceptionDraft.type}
                                      onChange={(e) =>
                                        setExceptionDraft({
                                          ...exceptionDraft,
                                          type: e.target
                                            .value as MysteryBoxExceptionType,
                                        })
                                      }
                                      className="min-h-[38px] rounded-lg border border-[#dfd5c7] px-2.5 text-xs"
                                    >
                                      {EXCEPTION_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>
                                    <input
                                      type="text"
                                      value={exceptionDraft.notes}
                                      onChange={(e) =>
                                        setExceptionDraft({
                                          ...exceptionDraft,
                                          notes: e.target.value,
                                        })
                                      }
                                      placeholder="Resolution / audit notes..."
                                      className="min-h-[38px] rounded-lg border border-[#dfd5c7] px-2.5 text-xs"
                                    />
                                    <button
                                      type="button"
                                      disabled={busyId !== null}
                                      onClick={() =>
                                        handleMeetupAction({
                                          action: "MARK_EXCEPTION",
                                          exchangeId: ex.id,
                                          exceptionType: exceptionDraft.type,
                                          notes: exceptionDraft.notes,
                                        })
                                      }
                                      className="min-h-[38px] rounded-lg bg-red-700 px-3 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                                    >
                                      Record Audited Exception
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 4: AUDIT LOG */}
                {activeTab === "audit" && (
                  <div className="rounded-2xl border border-[#e7dfd3] bg-white p-5">
                    <h3 className="font-serif text-lg font-semibold text-[#1f1a16]">
                      Immutable Round Audit Trail
                    </h3>
                    {details.auditLogs.length === 0 ? (
                      <p className="mt-3 text-sm text-[#6a6056]">
                        No audit entries recorded yet.
                      </p>
                    ) : (
                      <div className="mt-4 divide-y divide-[#efe8dd]">
                        {details.auditLogs.map((log) => (
                          <div
                            key={log.id}
                            className="flex flex-col justify-between gap-1 py-2.5 text-xs sm:flex-row sm:items-center"
                          >
                            <div>
                              <span className="font-mono font-semibold text-[#241428]">
                                {log.action}
                              </span>
                              {log.anonymousCode && (
                                <span className="ml-2 rounded bg-[#faf7f2] px-1.5 py-0.5 font-mono text-[11px] text-[#7c5c3d]">
                                  {log.anonymousCode}
                                </span>
                              )}
                              {log.exceptionType && (
                                <span className="ml-2 text-red-700">
                                  ({log.exceptionType})
                                </span>
                              )}
                              {log.notes && (
                                <span className="ml-2 text-[#5c534a]">
                                  — {log.notes}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#8c7e70]">
                              {log.createdAt
                                ? new Date(log.createdAt).toLocaleString()
                                : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
