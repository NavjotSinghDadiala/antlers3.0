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
import {
  mapRoundDoc,
  PUBLIC_MYSTERY_ROUNDS_CACHE_KEY,
} from "@/lib/mystery-box/rounds.server";

const createRoundSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(120),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(1000),
  coverImageUrl: z.string().url().optional(),
  status: z.enum(["DRAFT", "REGISTRATION_OPEN"]).default("REGISTRATION_OPEN"),
  registrationOpensAt: z.string().trim().max(40).optional(),
  registrationClosesAt: z.string().trim().min(4, "Registration closing date required.").max(40),
  contributionDeadline: z.string().trim().min(4, "Contribution deadline required.").max(40),
  meetupDate: z.string().trim().min(4, "Meetup date required.").max(60),
  meetupLocation: z.string().trim().min(2, "Meetup location required.").max(140),
  meetupVenueDetails: z.string().trim().max(400).optional(),
  maxParticipants: z.number().int().min(2).max(240).default(50),
  rules: z.string().trim().max(1200).optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const db = getAdminDb();
    const snap = await db
      .collection("mysteryBoxRounds")
      .orderBy("createdAt", "desc")
      .limit(30)
      .get();

    const rounds = snap.docs.map((doc) => mapRoundDoc(doc.id, doc.data()));
    return apiSuccess({ rounds });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const input = await parseJsonBody(request, createRoundSchema);

    const db = getAdminDb();
    const now = new Date().toISOString();
    const docRef = db.collection("mysteryBoxRounds").doc();

    const record = {
      title: input.title,
      description: input.description,
      ...(input.coverImageUrl ? { coverImageUrl: input.coverImageUrl } : {}),
      status: input.status,
      ...(input.registrationOpensAt
        ? { registrationOpensAt: input.registrationOpensAt }
        : {}),
      registrationClosesAt: input.registrationClosesAt,
      contributionDeadline: input.contributionDeadline,
      meetupDate: input.meetupDate,
      meetupLocation: input.meetupLocation,
      ...(input.meetupVenueDetails
        ? { meetupVenueDetails: input.meetupVenueDetails }
        : {}),
      maxParticipants: input.maxParticipants,
      participantCount: 0,
      approvedContributionCount: 0,
      ...(input.rules ? { rules: input.rules } : {}),
      allocationLocked: false,
      createdBy: admin.uid,
      createdAt: now,
      updatedAt: now,
    };

    const outboxVersion = await db.runTransaction(async (tx) => {
      const outboxIntent = await prepareCacheInvalidationInTx(
        tx,
        PUBLIC_MYSTERY_ROUNDS_CACHE_KEY
      );
      tx.set(docRef, record);
      tx.set(db.collection("mysteryBoxAuditLogs").doc(), {
        roundId: docRef.id,
        action: "ROUND_CREATED",
        actorUid: admin.uid,
        status: input.status,
        createdAt: now,
      });
      return commitCacheInvalidationInTx(tx, outboxIntent, now);
    });
    await invalidatePublicCache(PUBLIC_MYSTERY_ROUNDS_CACHE_KEY, {
      expectedOutboxVersion: outboxVersion,
    });

    return apiSuccess(
      { id: docRef.id, ...record },
      "Mystery Box round created.",
      201
    );
  } catch (error) {
    return apiError(error);
  }
}
