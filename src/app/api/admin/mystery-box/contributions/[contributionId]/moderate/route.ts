import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  commitCacheInvalidationInTx,
  prepareCacheInvalidationInTx,
} from "@/lib/integrations/cache-outbox.server";
import { invalidatePublicCache } from "@/lib/integrations/redis";
import { PUBLIC_MYSTERY_ROUNDS_CACHE_KEY } from "@/lib/mystery-box/rounds.server";
import { createNotification } from "@/lib/notifications/notify.server";

const moderateSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
  moderationNotes: z.string().trim().max(400).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ contributionId: string }> }
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { contributionId } = await context.params;
    const { decision, moderationNotes } = await parseJsonBody(
      request,
      moderateSchema
    );

    const db = getAdminDb();
    const contribRef = db
      .collection("mysteryBoxContributions")
      .doc(contributionId);
    const now = new Date().toISOString();

    const outcome = await db.runTransaction(async (tx) => {
      const snap = await tx.get(contribRef);
      if (!snap.exists) {
        throw new AppError(
          "Mystery Box contribution not found.",
          404,
          "CONTRIBUTION_NOT_FOUND"
        );
      }

      const c = snap.data() ?? {};
      const roundId = String(c.roundId);
      const roundRef = db.collection("mysteryBoxRounds").doc(roundId);
      const [roundSnap, outboxIntent] = await Promise.all([
        tx.get(roundRef),
        prepareCacheInvalidationInTx(tx, PUBLIC_MYSTERY_ROUNDS_CACHE_KEY),
      ]);
      if (!roundSnap.exists) {
        throw new AppError("Mystery Box round not found.", 404, "ROUND_NOT_FOUND");
      }

      const r = roundSnap.data() ?? {};
      if (r.allocationLocked) {
        throw new AppError(
          "Cannot moderate contributions after allocation is locked.",
          409,
          "ALLOCATION_LOCKED"
        );
      }

      const prevStatus = String(c.status ?? "PENDING");
      const nextStatus = decision === "APPROVE" ? "APPROVED" : "REJECTED";
      let countDelta = 0;
      if (prevStatus !== "APPROVED" && nextStatus === "APPROVED") countDelta = 1;
      if (prevStatus === "APPROVED" && nextStatus !== "APPROVED") countDelta = -1;

      tx.update(contribRef, {
        status: nextStatus,
        moderationNotes: moderationNotes ?? "",
        moderatedBy: admin.uid,
        moderatedAt: now,
        updatedAt: now,
      });

      if (countDelta !== 0) {
        tx.update(roundRef, {
          approvedContributionCount: Math.max(
            0,
            Number(r.approvedContributionCount ?? 0) + countDelta
          ),
          updatedAt: now,
        });
      }

      tx.set(db.collection("mysteryBoxAuditLogs").doc(), {
        roundId,
        action: `CONTRIBUTION_${nextStatus}`,
        actorUid: admin.uid,
        contributionId,
        notes: moderationNotes ?? "",
        createdAt: now,
      });
      const outboxVersion = commitCacheInvalidationInTx(tx, outboxIntent, now);

      return {
        roundId,
        roundTitle: String(r.title ?? "Mystery Box Round"),
        contributorUid: String(c.contributorUid),
        contributorEmail:
          typeof c.contributorEmail === "string"
            ? c.contributorEmail
            : undefined,
        itemName: String(c.itemName ?? "Contribution"),
        nextStatus,
        prevUpdatedAt: String(c.updatedAt ?? "init"),
        outboxVersion,
      };
    });

    await invalidatePublicCache(PUBLIC_MYSTERY_ROUNDS_CACHE_KEY, {
      expectedOutboxVersion: outcome.outboxVersion,
    });

    await createNotification({
      userId: outcome.contributorUid,
      title:
        outcome.nextStatus === "APPROVED"
          ? "Mystery Contribution Approved!"
          : "Mystery Contribution Needs Replacement",
      body:
        outcome.nextStatus === "APPROVED"
          ? `Your item "${outcome.itemName}" is approved for "${outcome.roundTitle}"! You are now in the random allocation pool.`
          : `Your item "${outcome.itemName}" was not approved${moderationNotes ? `: ${moderationNotes}` : ""}. You can submit a replacement before the deadline.`,
      href:
        outcome.nextStatus === "APPROVED"
          ? `/games/mystery-box/${outcome.roundId}/my-box`
          : `/games/mystery-box/${outcome.roundId}/contribute`,
      eventKey: `mb_mod:${contributionId}:${outcome.nextStatus}:${outcome.prevUpdatedAt}`,
      emailTo: outcome.contributorEmail,
      emailSubject:
        outcome.nextStatus === "APPROVED"
          ? `Antlers Mystery Box — "${outcome.itemName}" Approved!`
          : `Antlers Mystery Box — Action Needed for "${outcome.itemName}"`,
      category: "Mystery Box",
      statusLabel: outcome.nextStatus === "APPROVED" ? "Approved" : "Action Needed",
      statusTone: outcome.nextStatus === "APPROVED" ? "success" : "danger",
      ctaLabel:
        outcome.nextStatus === "APPROVED"
          ? "View My Box"
          : "Submit Replacement",
      details: [
        { label: "Round", value: outcome.roundTitle },
        { label: "Item", value: outcome.itemName },
        {
          label: "Status",
          value:
            outcome.nextStatus === "APPROVED"
              ? "Approved — Eligible for Allocation"
              : "Replacement Required",
        },
        ...(outcome.nextStatus !== "APPROVED" && moderationNotes
          ? [{ label: "Moderator Note", value: moderationNotes }]
          : []),
      ],
    });

    return apiSuccess(
      { contributionId, status: outcome.nextStatus },
      `Contribution ${outcome.nextStatus.toLowerCase()}.`
    );
  } catch (error) {
    return apiError(error);
  }
}
