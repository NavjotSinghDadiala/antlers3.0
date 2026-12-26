import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  commitCacheInvalidationInTx,
  prepareCacheInvalidationInTx,
} from "@/lib/integrations/cache-outbox.server";
import { invalidatePublicCache } from "@/lib/integrations/redis";
import { PUBLIC_SWAP_EVENTS_CACHE_KEY } from "@/lib/swaps/public-swaps.server";

const createSwapEventSchema = z.object({
  name: z.string().trim().min(3, "Event name must be at least 3 characters.").max(120),
  description: z.string().trim().min(10, "Provide a brief description.").max(600),
  status: z.enum(["PENDING", "REGISTRATION_OPEN"]).default("REGISTRATION_OPEN"),
  isWeekly: z.boolean().default(true),
  scheduledDay: z.string().trim().max(40).optional(),
  location: z.string().trim().max(120).optional(),
  registrationDeadline: z.string().trim().max(40).optional(),
  maxParticipants: z.number().int().min(2).max(500).default(50),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const input = await parseJsonBody(request, createSwapEventSchema);

    const db = getAdminDb();
    const now = new Date().toISOString();
    const docRef = db.collection("swapEvents").doc();

    const eventRecord = {
      name: input.name,
      description: input.description,
      status: input.status,
      isWeekly: input.isWeekly,
      ...(input.scheduledDay ? { scheduledDay: input.scheduledDay } : {}),
      ...(input.location ? { location: input.location } : {}),
      ...(input.registrationDeadline
        ? { registrationDeadline: input.registrationDeadline }
        : {}),
      maxParticipants: input.maxParticipants,
      approvedParticipantCount: 0,
      createdBy: admin.uid,
      createdAt: now,
      updatedAt: now,
    };

    const outboxVersion = await db.runTransaction(async (tx) => {
      const outboxIntent = await prepareCacheInvalidationInTx(
        tx,
        PUBLIC_SWAP_EVENTS_CACHE_KEY
      );
      tx.set(docRef, eventRecord);
      return commitCacheInvalidationInTx(tx, outboxIntent, now);
    });
    await invalidatePublicCache(PUBLIC_SWAP_EVENTS_CACHE_KEY, {
      expectedOutboxVersion: outboxVersion,
    });

    return apiSuccess(
      { id: docRef.id, ...eventRecord },
      "Swap event created.",
      201
    );
  } catch (error) {
    return apiError(error);
  }
}
