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

const VALID_CATEGORIES = [
  "electronics",
  "books",
  "tools",
  "sports_equipment",
  "musical_instruments",
  "event_props",
  "outdoor_gear",
  "home_essentials",
  "others",
] as const;

const uploadedImageSchema = z.object({
  secureUrl: z.string().url(),
  publicId: z.string().min(3).max(240),
});

const createItemSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters.").max(100),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(1200),
  category: z.enum(VALID_CATEGORIES),
  location: z.string().trim().min(2, "Location is required.").max(120),
  listingType: z.enum(["LEND", "DONATE"]).default("LEND"),
  condition: z.string().trim().max(80).optional(),
  maxDurationDays: z.number().int().min(1).max(90).optional(),
  images: z
    .array(uploadedImageSchema)
    .min(1, "Please upload at least one photograph.")
    .max(4, "Up to 4 photographs are supported."),
});

function buildSlug(name: string, id: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${base || "item"}-${id.slice(0, 6)}`;
}

export async function POST(request: Request) {
  let uploadedPublicIds: string[] = [];
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    await enforceRateLimit({
      scope: "item-create",
      identifier: session.uid,
      limit: 15,
      windowSeconds: 600,
    });
    const input = await parseJsonBody(request, createItemSchema);
    uploadedPublicIds = input.images.map((i) => i.publicId);

    // Strictly validate that every image URL comes from this project's Cloudinary account
    for (const img of input.images) {
      if (!isTrustedCloudinaryUrl(img.secureUrl)) {
        throw new AppError(
          "Untrusted image URL rejected. Upload photographs through Antlers.",
          400,
          "UNTRUSTED_IMAGE_URL"
        );
      }
    }

    const db = getAdminDb();
    const docRef = db.collection("items").doc();
    const now = new Date().toISOString();

    const record = {
      slug: buildSlug(input.name, docRef.id),
      name: input.name,
      description: input.description,
      category: input.category,
      location: input.location,
      listingType: input.listingType,
      ...(input.condition ? { condition: input.condition } : {}),
      ...(input.maxDurationDays ? { maxDurationDays: input.maxDurationDays } : {}),
      imageUrl: input.images[0].secureUrl,
      images: input.images,
      status: "PENDING", // Always starts in moderation; users can NEVER self-approve
      isAvailable: true,
      ownerId: session.uid,
      ownerUsername: session.displayName,
      createdAt: now,
      updatedAt: now,
    };

    await docRef.set(record);

    await createNotification({
      userId: session.uid,
      title: "Listing Submitted for Moderation",
      body: `"${input.name}" has been received and is queued for moderator approval.`,
      href: "/dashboard?intent=lend",
      eventKey: `item_submitted:${docRef.id}`,
      emailTo: session.email,
      emailSubject: `Antlers — "${input.name}" submitted for review`,
      category: "Listing Moderation",
      statusLabel: "Pending Review",
      statusTone: "warning",
      ctaLabel: "View Your Listings",
      itemImageUrl: record.imageUrl,
      itemImageAlt: input.name,
      itemHref: `/items/${docRef.id}`,
      details: [
        { label: "Item", value: input.name },
        { label: "Category", value: input.category.replace(/_/g, " ") },
        { label: "Type", value: input.listingType ?? "LEND" },
        { label: "Status", value: "Pending Moderation" },
      ],
    });

    return apiSuccess(
      { id: docRef.id, ...record },
      "Listing submitted for moderation.",
      201
    );
  } catch (error) {
    // Clean up orphaned Cloudinary uploads if persistence failed after upload
    if (uploadedPublicIds.length > 0 && !(error instanceof AppError && error.code === "UNTRUSTED_IMAGE_URL")) {
      await Promise.all(uploadedPublicIds.map((pid) => deleteCloudinaryAsset(pid)));
    }
    return apiError(error);
  }
}
