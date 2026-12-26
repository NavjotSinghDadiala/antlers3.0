import { assertSameOrigin } from "@/lib/api/origin";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  commitCacheInvalidationInTx,
  prepareCacheInvalidationInTx,
} from "@/lib/integrations/cache-outbox.server";
import { invalidatePublicCache } from "@/lib/integrations/redis";
import { PUBLIC_MYSTERY_ROUNDS_CACHE_KEY } from "@/lib/mystery-box/rounds.server";

export async function POST(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    await enforceRateLimit({
      scope: "mb-withdraw",
      identifier: session.uid,
      limit: 15,
      windowSeconds: 600,
    });
    const { roundId } = await context.params;

    const db = getAdminDb();
    const roundRef = db.collection("mysteryBoxRounds").doc(roundId);
    const partRef = db
      .collection("mysteryBoxParticipants")
      .doc(`${roundId}_${session.uid}`);
    const contribRef = db
      .collection("mysteryBoxContributions")
      .doc(`${roundId}_${session.uid}`);
    const now = new Date().toISOString();

    const outboxVersion = await db.runTransaction(async (tx) => {
      const [roundSnap, partSnap, contribSnap, outboxIntent] = await Promise.all([
        tx.get(roundRef),
        tx.get(partRef),
        tx.get(contribRef),
        prepareCacheInvalidationInTx(tx, PUBLIC_MYSTERY_ROUNDS_CACHE_KEY),
      ]);

      if (!roundSnap.exists) {
        throw new AppError("Mystery Box round not found.", 404, "ROUND_NOT_FOUND");
      }

      const r = roundSnap.data() ?? {};
      if (r.allocationLocked || r.status === "ALLOCATED" || r.status === "MEETUP_ACTIVE" || r.status === "COMPLETED") {
        throw new AppError(
          "Cannot withdraw after random allocation has been locked. Please contact an administrator.",
          409,
          "ALLOCATION_LOCKED"
        );
      }

      if (!partSnap.exists || partSnap.data()?.status !== "REGISTERED") {
        throw new AppError(
          "You are not currently registered for this round.",
          404,
          "NOT_REGISTERED"
        );
      }

      const hadApprovedContribution =
        contribSnap.exists && contribSnap.data()?.status === "APPROVED";

      tx.update(partRef, { status: "WITHDRAWN", updatedAt: now });
      tx.update(roundRef, {
        participantCount: Math.max(0, Number(r.participantCount ?? 0) - 1),
        ...(hadApprovedContribution
          ? {
              approvedContributionCount: Math.max(
                0,
                Number(r.approvedContributionCount ?? 0) - 1
              ),
            }
          : {}),
        updatedAt: now,
      });
      return commitCacheInvalidationInTx(tx, outboxIntent, now);
    });

    await invalidatePublicCache(PUBLIC_MYSTERY_ROUNDS_CACHE_KEY, {
      expectedOutboxVersion: outboxVersion,
    });

    return apiSuccess({ roundId, status: "WITHDRAWN" }, "Withdrawn from Mystery Box round.");
  } catch (error) {
    return apiError(error);
  }
}
