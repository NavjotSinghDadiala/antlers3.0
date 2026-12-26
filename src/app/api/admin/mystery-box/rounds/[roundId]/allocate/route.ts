import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import { invalidatePublicCache } from "@/lib/integrations/redis";
import {
  computePoolSnapshotHash,
  DERANGEMENT_ALGORITHM_VERSION,
  generateSecureDerangement,
  type EligibleEntry,
} from "@/lib/mystery-box/derangement.server";
import { PUBLIC_MYSTERY_ROUNDS_CACHE_KEY } from "@/lib/mystery-box/rounds.server";
import { createNotification } from "@/lib/notifications/notify.server";

/**
 * Generates and atomically locks a cryptographically secure random derangement
 * for all eligible participants (REGISTERED + APPROVED contribution).
 *
 * Guarantees:
 * - Minimum 2 eligible participants.
 * - Zero self-assignments (strict bijection derangement).
 * - Atomic lock preventing concurrent or duplicate allocations / rerolls.
 * - Full audit record stored in mysteryBoxAuditLogs.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { roundId } = await context.params;

    const db = getAdminDb();
    const roundRef = db.collection("mysteryBoxRounds").doc(roundId);
    const now = new Date().toISOString();

    // 1. Pre-read participants & approved contributions
    const [partSnap, contribSnap] = await Promise.all([
      db
        .collection("mysteryBoxParticipants")
        .where("roundId", "==", roundId)
        .where("status", "==", "REGISTERED")
        .limit(500)
        .get(),
      db
        .collection("mysteryBoxContributions")
        .where("roundId", "==", roundId)
        .where("status", "==", "APPROVED")
        .limit(500)
        .get(),
    ]);

    const registeredByUid = new Map<
      string,
      { email?: string; displayName: string }
    >();
    for (const doc of partSnap.docs) {
      const d = doc.data();
      registeredByUid.set(String(d.uid), {
        email: typeof d.email === "string" ? d.email : undefined,
        displayName: String(d.displayName ?? "Member"),
      });
    }

    const eligible: EligibleEntry[] = [];
    for (const doc of contribSnap.docs) {
      const d = doc.data();
      const uid = String(d.contributorUid);
      if (registeredByUid.has(uid)) {
        eligible.push({ uid, contributionId: doc.id });
      }
    }

    if (eligible.length < 2) {
      throw new AppError(
        `At least 2 eligible participants with approved contributions are required (currently ${eligible.length}).`,
        400,
        "INSUFFICIENT_PARTICIPANTS"
      );
    }

    // 2. Generate and mathematically validate CSPRNG derangement
    const assignments = generateSecureDerangement(eligible);
    const snapshotHash = computePoolSnapshotHash(eligible);

    // 3. Atomic transaction: verify round is unlocked, lock it, write all allocations + exchanges + audit log
    const roundTitle = await db.runTransaction(async (tx) => {
      const roundSnap = await tx.get(roundRef);
      if (!roundSnap.exists) {
        throw new AppError("Mystery Box round not found.", 404, "ROUND_NOT_FOUND");
      }

      const r = roundSnap.data() ?? {};
      if (r.allocationLocked || r.status === "ALLOCATED" || r.status === "MEETUP_ACTIVE" || r.status === "COMPLETED") {
        throw new AppError(
          "Random allocation is already locked for this round and cannot be rerolled.",
          409,
          "ALREADY_ALLOCATED"
        );
      }

      if (r.status === "CANCELLED" || r.status === "DRAFT") {
        throw new AppError(
          "Cannot allocate a draft or cancelled round.",
          400,
          "INVALID_ROUND_STATE"
        );
      }

      // Write all allocations & exchanges atomically
      for (const a of assignments) {
        const allocDocId = `${roundId}_${a.recipientUid}`;
        const allocRef = db.collection("mysteryBoxAllocations").doc(allocDocId);
        const exchangeRef = db.collection("mysteryBoxExchanges").doc(allocDocId);

        tx.set(allocRef, {
          roundId,
          recipientUid: a.recipientUid,
          contributorUid: a.contributorUid,
          contributionId: a.contributionId,
          anonymousCode: a.anonymousCode,
          createdAt: now,
        });

        tx.set(exchangeRef, {
          roundId,
          allocationId: allocDocId,
          anonymousCode: a.anonymousCode,
          contributorUid: a.contributorUid,
          recipientUid: a.recipientUid,
          contributionId: a.contributionId,
          status: "AWAITING_COLLECTION",
          updatedAt: now,
        });
      }

      tx.update(roundRef, {
        status: "ALLOCATED",
        allocationLocked: true,
        allocatedAt: now,
        eligibleParticipantCount: eligible.length,
        updatedAt: now,
      });

      tx.set(db.collection("mysteryBoxAuditLogs").doc(), {
        roundId,
        action: "ALLOCATION_LOCKED",
        actorUid: admin.uid,
        participantCount: eligible.length,
        algorithmVersion: DERANGEMENT_ALGORITHM_VERSION,
        snapshotHash,
        createdAt: now,
      });

      return String(r.title ?? "Mystery Box Round");
    });

    await invalidatePublicCache(PUBLIC_MYSTERY_ROUNDS_CACHE_KEY);

    // 4. Notify every allocated participant ("Your mystery is ready.") — ZERO contributor identity leaked!
    await Promise.all(
      assignments.map((a) => {
        const rec = registeredByUid.get(a.recipientUid);
        return createNotification({
          userId: a.recipientUid,
          title: "Your Mystery Is Ready!",
          body: `Random allocation for "${roundTitle}" is complete. Open your Mystery Box to reveal your surprise item!`,
          href: `/games/mystery-box/${roundId}/reveal`,
          eventKey: `mb_allocated:${roundId}:${a.recipientUid}`,
          emailTo: rec?.email,
          emailSubject: `Antlers Mystery Box — Your mystery for ${roundTitle} is ready!`,
        });
      })
    );

    return apiSuccess(
      {
        roundId,
        participantCount: eligible.length,
        algorithmVersion: DERANGEMENT_ALGORITHM_VERSION,
        snapshotHash,
        allocatedAt: now,
      },
      `Random allocation generated and locked for ${eligible.length} participants.`
    );
  } catch (error) {
    return apiError(error);
  }
}
