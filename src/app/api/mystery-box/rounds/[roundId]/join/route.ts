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
import { createNotification } from "@/lib/notifications/notify.server";

export async function POST(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    await enforceRateLimit({
      scope: "mb-join",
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

    const outcome = await db.runTransaction(async (tx) => {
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
      if (r.status !== "REGISTRATION_OPEN") {
        throw new AppError(
          "Registration is not open for this Mystery Box round.",
          400,
          "REGISTRATION_CLOSED"
        );
      }

      if (typeof r.registrationClosesAt === "string" && r.registrationClosesAt) {
        const closeMs = Date.parse(r.registrationClosesAt);
        if (!Number.isNaN(closeMs) && Date.now() > closeMs) {
          throw new AppError(
            "The registration deadline for this round has passed.",
            400,
            "REGISTRATION_DEADLINE_PASSED"
          );
        }
      }

      if (partSnap.exists && partSnap.data()?.status === "REGISTERED") {
        throw new AppError(
          "You are already registered for this Mystery Box round.",
          409,
          "ALREADY_REGISTERED"
        );
      }

      const max = Number(r.maxParticipants ?? 0);
      const count = Number(r.participantCount ?? 0);
      if (max > 0 && count >= max) {
        throw new AppError(
          "This Mystery Box round has reached maximum capacity.",
          409,
          "ROUND_FULL"
        );
      }

      tx.set(partRef, {
        roundId,
        uid: session.uid,
        displayName: session.displayName,
        email: session.email,
        photoURL: session.photoURL,
        status: "REGISTERED",
        registeredAt: now,
        updatedAt: now,
      });

      const hasApprovedContribution =
        contribSnap.exists && contribSnap.data()?.status === "APPROVED";

      tx.update(roundRef, {
        participantCount: count + 1,
        ...(hasApprovedContribution
          ? {
              approvedContributionCount:
                Number(r.approvedContributionCount ?? 0) + 1,
            }
          : {}),
        updatedAt: now,
      });
      const outboxVersion = commitCacheInvalidationInTx(tx, outboxIntent, now);

      return {
        roundId,
        roundTitle: String(r.title ?? "Mystery Box Round"),
        participantCount: count + 1,
        prevCycleKey: String(partSnap.exists ? (partSnap.data()?.updatedAt ?? "rejoin") : "initial"),
        outboxVersion,
      };
    });

    await invalidatePublicCache(PUBLIC_MYSTERY_ROUNDS_CACHE_KEY, {
      expectedOutboxVersion: outcome.outboxVersion,
    });

    await createNotification({
      userId: session.uid,
      title: "Joined Mystery Box!",
      body: `You're in for "${outcome.roundTitle}". Submit your one mystery contribution before the deadline to enter the random allocation.`,
      href: `/games/mystery-box/${roundId}/contribute`,
      eventKey: `mb_join:${roundId}:${session.uid}:${outcome.prevCycleKey}`,
      emailTo: session.email,
      emailSubject: `Antlers Mystery Box — Welcome to ${outcome.roundTitle}!`,
      category: "Mystery Box",
      statusLabel: "Registered",
      statusTone: "mystery",
      ctaLabel: "Submit Your Contribution",
      details: [
        { label: "Round", value: outcome.roundTitle },
        { label: "Status", value: "Registered" },
        { label: "Next Step", value: "Submit one item for moderation" },
      ],
    });

    return apiSuccess(outcome, "Successfully joined Mystery Box round.", 201);
  } catch (error) {
    return apiError(error);
  }
}
