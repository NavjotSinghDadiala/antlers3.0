import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  commitCacheInvalidationInTx,
  prepareCacheInvalidationInTx,
} from "@/lib/integrations/cache-outbox.server";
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

    const candidateUids: string[] = [];
    for (const doc of contribSnap.docs) {
      const d = doc.data();
      const uid = String(d.contributorUid);
      if (registeredByUid.has(uid)) {
        candidateUids.push(uid);
      }
    }

    if (candidateUids.length < 2) {
      throw new AppError(
        `At least 2 eligible participants with approved contributions are required (currently ${candidateUids.length}).`,
        400,
        "INSUFFICIENT_PARTICIPANTS"
      );
    }

    // Firestore atomic transactions allow max 500 writes: 2N + 2 <= 482 => N <= 240
    if (candidateUids.length > 240) {
      throw new AppError(
        `Atomic allocation supports up to 240 eligible participants per round (currently ${candidateUids.length}).`,
        400,
        "POOL_EXCEEDS_ATOMIC_LIMIT"
      );
    }

    // 2. Atomic transaction: re-verify every candidate's live participant & contribution state,
    //    generate & validate uniform CSPRNG derangement, lock round, and write all allocations + exchanges.
    const txResult = await db.runTransaction(async (tx) => {
      const [roundSnap, outboxIntent] = await Promise.all([
        tx.get(roundRef),
        prepareCacheInvalidationInTx(tx, PUBLIC_MYSTERY_ROUNDS_CACHE_KEY),
      ]);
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

      // Re-verify live transactional state for every candidate (prevents withdraw/reject race)
      const verifiedSnaps = await Promise.all(
        candidateUids.map(async (uid) => {
          const docId = `${roundId}_${uid}`;
          const [pSnap, cSnap] = await Promise.all([
            tx.get(db.collection("mysteryBoxParticipants").doc(docId)),
            tx.get(db.collection("mysteryBoxContributions").doc(docId)),
          ]);
          return { uid, docId, pSnap, cSnap };
        })
      );

      const eligible: EligibleEntry[] = [];
      for (const item of verifiedSnaps) {
        if (
          item.pSnap.exists &&
          item.pSnap.data()?.status === "REGISTERED" &&
          item.cSnap.exists &&
          item.cSnap.data()?.status === "APPROVED"
        ) {
          eligible.push({ uid: item.uid, contributionId: item.docId });
        }
      }

      if (eligible.length < 2) {
        throw new AppError(
          `At least 2 eligible participants with approved contributions are required (currently ${eligible.length}).`,
          400,
          "INSUFFICIENT_PARTICIPANTS"
        );
      }

      const assignments = generateSecureDerangement(eligible);
      const snapshotHash = computePoolSnapshotHash(eligible);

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
      const outboxVersion = commitCacheInvalidationInTx(tx, outboxIntent, now);

      return {
        roundTitle: String(r.title ?? "Mystery Box Round"),
        eligibleCount: eligible.length,
        assignments,
        snapshotHash,
        outboxVersion,
      };
    });

    await invalidatePublicCache(PUBLIC_MYSTERY_ROUNDS_CACHE_KEY, {
      expectedOutboxVersion: txResult.outboxVersion,
    });

    // 3. Notify every allocated participant ("Your mystery is ready.") — ZERO contributor identity leaked!
    await Promise.all(
      txResult.assignments.map((a) => {
        const rec = registeredByUid.get(a.recipientUid);
        return createNotification({
          userId: a.recipientUid,
          title: "Your Mystery Is Ready!",
          body: `Random allocation for "${txResult.roundTitle}" is complete. Open your Mystery Box to reveal your surprise item!`,
          href: `/games/mystery-box/${roundId}/reveal`,
          eventKey: `mb_allocated:${roundId}:${a.recipientUid}`,
          emailTo: rec?.email,
          emailSubject: `Antlers Mystery Box — Your mystery for ${txResult.roundTitle} is ready!`,
          category: "Mystery Box",
          statusLabel: "Allocated",
          statusTone: "mystery",
          ctaLabel: "Open Your Mystery Box",
          details: [
            { label: "Round", value: txResult.roundTitle },
            { label: "Status", value: "Random Allocation Complete" },
            { label: "Privacy", value: "Contributor remains anonymous until receipt" },
          ],
        });
      })
    );

    return apiSuccess(
      {
        roundId,
        participantCount: txResult.eligibleCount,
        algorithmVersion: DERANGEMENT_ALGORITHM_VERSION,
        snapshotHash: txResult.snapshotHash,
        allocatedAt: now,
      },
      `Random allocation generated and locked for ${txResult.eligibleCount} participants.`
    );
  } catch (error) {
    return apiError(error);
  }
}
