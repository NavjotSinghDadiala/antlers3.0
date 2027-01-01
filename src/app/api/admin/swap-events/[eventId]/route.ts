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
import { createNotification } from "@/lib/notifications/notify.server";
import { PUBLIC_SWAP_EVENTS_CACHE_KEY } from "@/lib/swaps/public-swaps.server";

const updateEventSchema = z.object({
  status: z
    .enum([
      "PENDING",
      "REGISTRATION_OPEN",
      "REGISTRATION_CLOSED",
      "ACTIVE",
      "COMPLETED",
      "CANCELLED",
    ])
    .optional(),
  name: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(10).max(600).optional(),
  location: z.string().trim().max(120).optional(),
  registrationDeadline: z.string().trim().max(40).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { eventId } = await context.params;
    const input = await parseJsonBody(request, updateEventSchema);

    const db = getAdminDb();
    const ref = db.collection("swapEvents").doc(eventId);
    const now = new Date().toISOString();
    const updates: Record<string, unknown> = {
      updatedBy: admin.uid,
      updatedAt: now,
    };
    if (input.status !== undefined) updates.status = input.status;
    if (input.name !== undefined) updates.name = input.name;
    if (input.description !== undefined) updates.description = input.description;
    if (input.location !== undefined) updates.location = input.location;
    if (input.registrationDeadline !== undefined) {
      updates.registrationDeadline = input.registrationDeadline;
    }

    const { existing, outboxVersion } = await db.runTransaction(async (tx) => {
      const [snap, outboxIntent] = await Promise.all([
        tx.get(ref),
        prepareCacheInvalidationInTx(tx, PUBLIC_SWAP_EVENTS_CACHE_KEY),
      ]);
      if (!snap.exists) {
        throw new AppError("Swap event not found.", 404, "EVENT_NOT_FOUND");
      }
      const data = snap.data() ?? {};
      tx.update(ref, updates);
      const version = commitCacheInvalidationInTx(tx, outboxIntent, now);
      return { existing: data, outboxVersion: version };
    });

    await invalidatePublicCache(PUBLIC_SWAP_EVENTS_CACHE_KEY, {
      expectedOutboxVersion: outboxVersion,
    });

    // Notify registered participants when an event is cancelled
    if (input.status === "CANCELLED" && existing.status !== "CANCELLED") {
      const regSnap = await ref.collection("registrations").limit(100).get();
      const eventName = String(input.name ?? existing.name ?? "Swap Event");
      await Promise.all(
        regSnap.docs.map((doc) =>
          createNotification({
            userId: doc.id,
            title: "Swap Event Cancelled",
            body: `"${eventName}" has been cancelled by the Antlers team.`,
            href: "/swap-events",
            eventKey: `event_cancel:${eventId}:${doc.id}`,
            category: "Swap Events",
            statusLabel: "Cancelled",
            statusTone: "danger",
            ctaLabel: "View Swap Events",
            details: [
              { label: "Event", value: eventName },
              { label: "Status", value: "Cancelled" },
            ],
          })
        )
      );
    }

    return apiSuccess(
      { eventId, status: input.status ?? existing.status },
      input.status
        ? `Swap event status updated to ${input.status}.`
        : "Swap event updated."
    );
  } catch (error) {
    return apiError(error);
  }
}
