import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  deleteCloudinaryAsset,
  isTrustedCloudinaryUrl,
} from "@/lib/integrations/cloudinary";
import { createNotification } from "@/lib/notifications/notify.server";

const contributionSchema = z.object({
  itemName: z.string().trim().min(3, "Item name must be at least 3 characters.").max(100),
  description: z
    .string()
    .trim()
    .min(10, "Describe your mystery item in at least 10 characters.")
    .max(1000),
  category: z.enum([
    "electronics",
    "books",
    "tools",
    "sports_equipment",
    "musical_instruments",
    "event_props",
    "outdoor_gear",
    "home_essentials",
    "others",
  ]),
  condition: z.string().trim().min(2, "Specify item condition.").max(80),
  images: z
    .array(
      z.object({
        secureUrl: z.string().url(),
        publicId: z.string().min(3).max(240),
      })
    )
    .min(1, "Please upload at least one photograph.")
    .max(4, "Up to 4 photographs are allowed."),
  adminNotes: z.string().trim().max(400).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  let uploadedPublicIds: string[] = [];
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    await enforceRateLimit({
      scope: "mb-contribute",
      identifier: session.uid,
      limit: 15,
      windowSeconds: 600,
    });

    const { roundId } = await context.params;
    const input = await parseJsonBody(request, contributionSchema);
    uploadedPublicIds = input.images.map((i) => i.publicId);

    // Strictly validate that every image URL comes from this project's Cloudinary account
    // and never embeds the contributor's UID in the URL/publicId (privacy invariant).
    for (const img of input.images) {
      if (!isTrustedCloudinaryUrl(img.secureUrl)) {
        throw new AppError(
          "Untrusted image URL. Please upload photographs through Antlers.",
          400,
          "UNTRUSTED_IMAGE_URL"
        );
      }
      if (
        img.secureUrl.includes(session.uid) ||
        img.publicId.includes(session.uid)
      ) {
        throw new AppError(
          "Please upload Mystery Box photographs using the Mystery Box uploader.",
          400,
          "NON_ANONYMOUS_IMAGE_PATH"
        );
      }
    }

    const db = getAdminDb();
    const docId = `${roundId}_${session.uid}`;
    const roundRef = db.collection("mysteryBoxRounds").doc(roundId);
    const partRef = db.collection("mysteryBoxParticipants").doc(docId);
    const contribRef = db.collection("mysteryBoxContributions").doc(docId);
    const now = new Date().toISOString();

    let replacedPublicIds: string[] = [];

    const outcome = await db.runTransaction(async (tx) => {
      const [roundSnap, partSnap, existingSnap] = await Promise.all([
        tx.get(roundRef),
        tx.get(partRef),
        tx.get(contribRef),
      ]);

      if (!roundSnap.exists) {
        throw new AppError("Mystery Box round not found.", 404, "ROUND_NOT_FOUND");
      }

      const r = roundSnap.data() ?? {};
      if (r.allocationLocked || r.status !== "REGISTRATION_OPEN") {
        throw new AppError(
          "Contributions are closed for this Mystery Box round.",
          400,
          "CONTRIBUTIONS_CLOSED"
        );
      }

      if (typeof r.contributionDeadline === "string" && r.contributionDeadline) {
        const deadlineMs = Date.parse(r.contributionDeadline);
        if (!Number.isNaN(deadlineMs) && Date.now() > deadlineMs) {
          throw new AppError(
            "The contribution deadline for this round has passed.",
            400,
            "CONTRIBUTION_DEADLINE_PASSED"
          );
        }
      }

      if (!partSnap.exists || partSnap.data()?.status !== "REGISTERED") {
        throw new AppError(
          "You must join this Mystery Box round before submitting a contribution.",
          403,
          "NOT_REGISTERED"
        );
      }

      // Enforce ONE contribution per participant per round; allow replacement ONLY if REJECTED
      if (existingSnap.exists) {
        const prev = existingSnap.data() ?? {};
        if (prev.status === "APPROVED") {
          throw new AppError(
            "Your contribution has already been approved for this round.",
            409,
            "CONTRIBUTION_ALREADY_APPROVED"
          );
        }
        if (prev.status === "PENDING") {
          throw new AppError(
            "You already have a contribution pending moderation for this round.",
            409,
            "DUPLICATE_CONTRIBUTION"
          );
        }
        // status === "REJECTED": clean up removed images from prior rejected submission
        const newIds = new Set(input.images.map((i) => i.publicId));
        const prevImages = Array.isArray(prev.images)
          ? (prev.images as Array<{ publicId?: string }>)
          : [];
        replacedPublicIds = prevImages
          .map((i) => i.publicId)
          .filter((pid): pid is string => Boolean(pid && !newIds.has(pid)));
      }

      tx.set(contribRef, {
        roundId,
        contributorUid: session.uid,
        contributorName: session.displayName,
        contributorEmail: session.email,
        itemName: input.itemName,
        description: input.description,
        category: input.category,
        condition: input.condition,
        images: input.images,
        ...(input.adminNotes ? { adminNotes: input.adminNotes } : {}),
        status: "PENDING",
        createdAt: existingSnap.exists
          ? String(existingSnap.data()?.createdAt ?? now)
          : now,
        updatedAt: now,
      });

      return {
        id: docId,
        roundTitle: String(r.title ?? "Mystery Box Round"),
        isReplacement: existingSnap.exists,
        prevCycleKey: existingSnap.exists
          ? String(existingSnap.data()?.updatedAt ?? "replacement")
          : "initial",
      };
    });

    // Clean up replaced Cloudinary images post-commit
    if (replacedPublicIds.length > 0) {
      await Promise.all(replacedPublicIds.map((pid) => deleteCloudinaryAsset(pid)));
    }

    await createNotification({
      userId: session.uid,
      title: outcome.isReplacement
        ? "Replacement Contribution Submitted"
        : "Mystery Contribution Submitted",
      body: `Your item "${input.itemName}" for "${outcome.roundTitle}" is awaiting admin approval.`,
      href: `/games/mystery-box/${roundId}/my-box`,
      eventKey: `mb_contrib:${docId}:${outcome.prevCycleKey}`,
      emailTo: session.email,
      category: "Mystery Box",
      statusLabel: "Pending Approval",
      statusTone: "warning",
      ctaLabel: "View My Box",
      details: [
        { label: "Round", value: outcome.roundTitle },
        { label: "Item", value: input.itemName },
        { label: "Status", value: "Pending Moderator Approval" },
      ],
    });

    return apiSuccess(
      { id: outcome.id, status: "PENDING" },
      "Contribution submitted for admin approval.",
      201
    );
  } catch (error) {
    // Clean up newly uploaded Cloudinary images if submission failed
    if (uploadedPublicIds.length > 0) {
      await Promise.all(
        uploadedPublicIds.map((pid) => deleteCloudinaryAsset(pid))
      ).catch(() => undefined);
    }
    return apiError(error);
  }
}
