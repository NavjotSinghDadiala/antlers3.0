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

const updateRoundSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(10).max(1000).optional(),
  status: z
    .enum([
      "DRAFT",
      "REGISTRATION_OPEN",
      "CONTRIBUTION_CLOSED",
      "MEETUP_ACTIVE",
      "COMPLETED",
      "CANCELLED",
    ])
    .optional(),
  registrationClosesAt: z.string().trim().max(40).optional(),
  contributionDeadline: z.string().trim().max(40).optional(),
  meetupDate: z.string().trim().max(60).optional(),
  meetupLocation: z.string().trim().max(140).optional(),
  meetupVenueDetails: z.string().trim().max(400).optional(),
  maxParticipants: z.number().int().min(2).max(240).optional(),
  rules: z.string().trim().max(1200).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { roundId } = await context.params;
    const input = await parseJsonBody(request, updateRoundSchema);

    const db = getAdminDb();
    const ref = db.collection("mysteryBoxRounds").doc(roundId);
    const now = new Date().toISOString();

    const { existing, outboxVersion } = await db.runTransaction(async (tx) => {
      const [snap, outboxIntent] = await Promise.all([
        tx.get(ref),
        prepareCacheInvalidationInTx(tx, PUBLIC_MYSTERY_ROUNDS_CACHE_KEY),
      ]);
      if (!snap.exists) {
        throw new AppError("Mystery Box round not found.", 404, "ROUND_NOT_FOUND");
      }

      const data = snap.data() ?? {};
      const currentStatus = String(data.status ?? "DRAFT");

      const ALLOWED_TRANSITIONS: Record<string, Set<string>> = {
        DRAFT: new Set(["REGISTRATION_OPEN", "CANCELLED"]),
        REGISTRATION_OPEN: new Set(["CONTRIBUTION_CLOSED", "CANCELLED"]),
        CONTRIBUTION_CLOSED: new Set(["REGISTRATION_OPEN", "CANCELLED"]),
        ALLOCATED: new Set(["MEETUP_ACTIVE", "COMPLETED", "CANCELLED"]),
        MEETUP_ACTIVE: new Set(["COMPLETED", "CANCELLED"]),
        COMPLETED: new Set(),
        CANCELLED: new Set(),
      };

      if (input.status && input.status !== currentStatus) {
        const allowed = ALLOWED_TRANSITIONS[currentStatus] ?? new Set();
        if (!allowed.has(input.status)) {
          throw new AppError(
            `Invalid round status transition from ${currentStatus} to ${input.status}.`,
            400,
            "INVALID_STATUS_TRANSITION"
          );
        }
      }

      if (
        (input.status === "MEETUP_ACTIVE" || input.status === "COMPLETED") &&
        !data.allocationLocked
      ) {
        throw new AppError(
          "Generate and lock random allocation before starting or completing the meetup.",
          400,
          "ALLOCATION_REQUIRED"
        );
      }

      const updates: Record<string, unknown> = {
        updatedBy: admin.uid,
        updatedAt: now,
      };
      for (const [k, v] of Object.entries(input)) {
        if (v !== undefined) updates[k] = v;
      }

      tx.update(ref, updates);
      tx.set(db.collection("mysteryBoxAuditLogs").doc(), {
        roundId,
        action: "ROUND_UPDATED",
        actorUid: admin.uid,
        changes: Object.keys(input),
        nextStatus: input.status ?? data.status,
        createdAt: now,
      });
      const version = commitCacheInvalidationInTx(tx, outboxIntent, now);
      return { existing: data, outboxVersion: version };
    });

    await invalidatePublicCache(PUBLIC_MYSTERY_ROUNDS_CACHE_KEY, {
      expectedOutboxVersion: outboxVersion,
    });

    // Notify registered participants on cancellation, completion, or meetup location/date change
    const roundTitle = String(input.title ?? existing.title ?? "Mystery Box Round");
    const shouldNotifyCancel =
      input.status === "CANCELLED" && existing.status !== "CANCELLED";
    const shouldNotifyComplete =
      input.status === "COMPLETED" && existing.status !== "COMPLETED";
    const shouldNotifyMeetupChange =
      (input.meetupDate && input.meetupDate !== existing.meetupDate) ||
      (input.meetupLocation && input.meetupLocation !== existing.meetupLocation);

    if (shouldNotifyCancel || shouldNotifyComplete || shouldNotifyMeetupChange) {
      const partSnap = await db
        .collection("mysteryBoxParticipants")
        .where("roundId", "==", roundId)
        .where("status", "==", "REGISTERED")
        .limit(200)
        .get();

      const title = shouldNotifyCancel
        ? "Mystery Box Round Cancelled"
        : shouldNotifyComplete
          ? "Mystery Box Round Completed!"
          : "Mystery Box Meetup Details Updated";
      const body = shouldNotifyCancel
        ? `"${roundTitle}" has been cancelled by the Antlers team.`
        : shouldNotifyComplete
          ? `Thank you for being part of "${roundTitle}"! Visit your Mystery Box page to view your completed memory.`
          : `Meetup details for "${roundTitle}" were updated. Please check the new schedule and venue.`;

      const prevUpdatedAt = String(existing.updatedAt ?? "init");
      await Promise.all(
        partSnap.docs.map((doc) =>
          createNotification({
            userId: String(doc.data().uid),
            title,
            body,
            href: `/games/mystery-box/${roundId}/my-box`,
            eventKey: `mb_round_update:${roundId}:${input.status ?? "meetup"}:${prevUpdatedAt}:${doc.data().uid}`,
            category: "Mystery Box",
            statusLabel: shouldNotifyCancel
              ? "Cancelled"
              : shouldNotifyComplete
                ? "Completed"
                : "Schedule Updated",
            statusTone: shouldNotifyCancel
              ? "danger"
              : shouldNotifyComplete
                ? "success"
                : "mystery",
            ctaLabel: "View Round Details",
            details: [
              { label: "Round", value: roundTitle },
              {
                label: "Update",
                value: shouldNotifyCancel
                  ? "Round Cancelled"
                  : shouldNotifyComplete
                    ? "Round Completed"
                    : "Meetup Details Updated",
              },
            ],
          })
        )
      );
    }

    return apiSuccess(
      { id: roundId, status: input.status ?? existing.status },
      "Mystery Box round updated."
    );
  } catch (error) {
    return apiError(error);
  }
}
