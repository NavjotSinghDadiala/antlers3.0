import { cache } from "react";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { getOrSetPublicCache } from "@/lib/integrations/redis";
import type {
  MysteryBoxContribution,
  MysteryBoxExchangeStatus,
  MysteryBoxParticipant,
  MysteryBoxRound,
  RecipientMysteryReveal,
} from "@/types/mystery-box";

export const PUBLIC_MYSTERY_ROUNDS_CACHE_KEY = "antlers3:public:mystery-box-rounds";

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

export function mapRoundDoc(id: string, d: Record<string, unknown>): MysteryBoxRound {
  return {
    id,
    title: str(d.title, "Mystery Box Round"),
    description: str(d.description),
    coverImageUrl: typeof d.coverImageUrl === "string" ? d.coverImageUrl : undefined,
    status: str(d.status, "DRAFT") as MysteryBoxRound["status"],
    registrationOpensAt:
      typeof d.registrationOpensAt === "string" ? d.registrationOpensAt : undefined,
    registrationClosesAt: str(d.registrationClosesAt),
    contributionDeadline: str(d.contributionDeadline),
    meetupDate: str(d.meetupDate),
    meetupLocation: str(d.meetupLocation),
    meetupVenueDetails:
      typeof d.meetupVenueDetails === "string" ? d.meetupVenueDetails : undefined,
    maxParticipants: typeof d.maxParticipants === "number" ? d.maxParticipants : 50,
    participantCount: typeof d.participantCount === "number" ? d.participantCount : 0,
    approvedContributionCount:
      typeof d.approvedContributionCount === "number" ? d.approvedContributionCount : 0,
    rules: typeof d.rules === "string" ? d.rules : undefined,
    allocationLocked: Boolean(d.allocationLocked),
    allocatedAt: typeof d.allocatedAt === "string" ? d.allocatedAt : undefined,
    createdBy: str(d.createdBy),
    createdAt: str(d.createdAt),
    updatedAt: str(d.updatedAt),
  };
}

/**
 * Public read-only loader for published Mystery Box rounds (excludes DRAFT).
 * Cached in Upstash Redis (120s TTL, fail-open) and invalidated on all admin round mutations.
 * Strictly contains ONLY public round metadata — NEVER participant or allocation data.
 */
export const getPublicMysteryBoxRounds = cache(async (): Promise<MysteryBoxRound[]> => {
  if (!isFirebaseAdminConfigured()) return [];

  try {
    return await getOrSetPublicCache<MysteryBoxRound[]>(
      PUBLIC_MYSTERY_ROUNDS_CACHE_KEY,
      120,
      async () => {
        const db = getAdminDb();
        const snap = await db
          .collection("mysteryBoxRounds")
          .orderBy("createdAt", "desc")
          .limit(20)
          .get();

        return snap.docs
          .map((doc) => mapRoundDoc(doc.id, doc.data()))
          .filter((r) => r.status !== "DRAFT");
      }
    );
  } catch {
    return [];
  }
});

export async function getMysteryBoxRoundById(
  roundId: string,
  allowDraft = false
): Promise<MysteryBoxRound | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const snap = await getAdminDb()
    .collection("mysteryBoxRounds")
    .doc(roundId)
    .get()
    .catch(() => null);
  if (!snap || !snap.exists) return null;
  const round = mapRoundDoc(snap.id, snap.data() ?? {});
  if (!allowDraft && round.status === "DRAFT") return null;
  return round;
}

export interface UserMysteryBoxState {
  round: MysteryBoxRound;
  participant: MysteryBoxParticipant | null;
  contribution: MysteryBoxContribution | null;
  reveal: RecipientMysteryReveal | null;
}

/**
 * Strictly server-side loader for an authenticated user's Mystery Box state in a round.
 * NEVER exposes contributor identity unless exchangeStatus === "COMPLETED".
 */
export async function getUserMysteryBoxState(
  roundId: string,
  uid: string
): Promise<UserMysteryBoxState | null> {
  if (!isFirebaseAdminConfigured()) return null;

  const round = await getMysteryBoxRoundById(roundId, false);
  if (!round) return null;

  const db = getAdminDb();
  const participantId = `${roundId}_${uid}`;
  const [partSnap, contribSnap, allocSnap] = await Promise.all([
    db.collection("mysteryBoxParticipants").doc(participantId).get().catch(() => null),
    db.collection("mysteryBoxContributions").doc(participantId).get().catch(() => null),
    db.collection("mysteryBoxAllocations").doc(participantId).get().catch(() => null),
  ]);

  const participant: MysteryBoxParticipant | null = partSnap?.exists
    ? {
        id: partSnap.id,
        roundId,
        uid,
        displayName: str(partSnap.data()?.displayName, "Member"),
        email: str(partSnap.data()?.email),
        photoURL:
          typeof partSnap.data()?.photoURL === "string"
            ? (partSnap.data()?.photoURL as string)
            : null,
        status:
          partSnap.data()?.status === "WITHDRAWN" ? "WITHDRAWN" : "REGISTERED",
        checkedInAt:
          typeof partSnap.data()?.checkedInAt === "string"
            ? (partSnap.data()?.checkedInAt as string)
            : undefined,
        registeredAt: str(partSnap.data()?.registeredAt),
        updatedAt: str(partSnap.data()?.updatedAt),
      }
    : null;

  const contribution: MysteryBoxContribution | null = contribSnap?.exists
    ? {
        id: contribSnap.id,
        roundId,
        contributorUid: uid,
        contributorName: str(contribSnap.data()?.contributorName),
        contributorEmail: str(contribSnap.data()?.contributorEmail),
        itemName: str(contribSnap.data()?.itemName),
        description: str(contribSnap.data()?.description),
        category: str(
          contribSnap.data()?.category,
          "others"
        ) as MysteryBoxContribution["category"],
        condition: str(contribSnap.data()?.condition, "Good"),
        images: Array.isArray(contribSnap.data()?.images)
          ? (contribSnap.data()?.images as MysteryBoxContribution["images"])
          : [],
        adminNotes:
          typeof contribSnap.data()?.adminNotes === "string"
            ? (contribSnap.data()?.adminNotes as string)
            : undefined,
        status: str(
          contribSnap.data()?.status,
          "PENDING"
        ) as MysteryBoxContribution["status"],
        moderationNotes:
          typeof contribSnap.data()?.moderationNotes === "string"
            ? (contribSnap.data()?.moderationNotes as string)
            : undefined,
        moderatedAt:
          typeof contribSnap.data()?.moderatedAt === "string"
            ? (contribSnap.data()?.moderatedAt as string)
            : undefined,
        createdAt: str(contribSnap.data()?.createdAt),
        updatedAt: str(contribSnap.data()?.updatedAt),
      }
    : null;

  let reveal: RecipientMysteryReveal | null = null;
  if (allocSnap?.exists && round.allocationLocked) {
    const ad = allocSnap.data() ?? {};
    // Double-check recipient ownership strictly on server
    if (ad.recipientUid === uid) {
      const [allocContribSnap, exchangeSnap] = await Promise.all([
        db
          .collection("mysteryBoxContributions")
          .doc(String(ad.contributionId))
          .get()
          .catch(() => null),
        db
          .collection("mysteryBoxExchanges")
          .doc(allocSnap.id)
          .get()
          .catch(() => null),
      ]);

      if (allocContribSnap?.exists) {
        const cd = allocContribSnap.data() ?? {};
        const ed = exchangeSnap?.exists ? exchangeSnap.data() ?? {} : {};
        const exchangeStatus = str(
          ed.status,
          "AWAITING_COLLECTION"
        ) as MysteryBoxExchangeStatus;
        const contributorRevealed = exchangeStatus === "COMPLETED";

        reveal = {
          roundId: round.id,
          roundTitle: round.title,
          meetupDate: round.meetupDate,
          meetupLocation: round.meetupLocation,
          meetupVenueDetails: round.meetupVenueDetails,
          anonymousCode: str(ad.anonymousCode),
          itemName: str(cd.itemName, "Mystery Gift"),
          description: str(cd.description),
          category: str(cd.category, "others") as RecipientMysteryReveal["category"],
          condition: str(cd.condition, "Good"),
          images: Array.isArray(cd.images)
            ? (cd.images as RecipientMysteryReveal["images"])
            : [],
          exchangeStatus,
          collectedAt:
            typeof ed.collectedAt === "string" ? ed.collectedAt : undefined,
          distributedAt:
            typeof ed.distributedAt === "string" ? ed.distributedAt : undefined,
          recipientConfirmedAt:
            typeof ed.recipientConfirmedAt === "string"
              ? ed.recipientConfirmedAt
              : undefined,
          contributorRevealed,
          // PRIVACY INVARIANT: Contributor identity strictly omitted until COMPLETED
          ...(contributorRevealed
            ? { contributorName: str(cd.contributorName, "Community Member") }
            : {}),
        };
      }
    }
  }

  return { round, participant, contribution, reveal };
}
