import { cache } from "react";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { getOrSetPublicCache } from "@/lib/integrations/redis";
import { optimizeCloudinaryUrl } from "@/lib/media/cloudinary-assets";
import type { Item } from "@/types/item";

export type DiscoveryDataStatus = "ready" | "unconfigured" | "error";

export interface PublicItemsResult {
  items: Item[];
  status: DiscoveryDataStatus;
  errorMessage?: string;
}

export const PUBLIC_ITEMS_CACHE_KEY = "antlers3:public:items";

/**
 * Server-side read-only loader for APPROVED public listings in Firestore.
 * Uses React.cache (per-request deduplication) + fail-open Upstash Redis (60s TTL).
 * Strictly caches ONLY publicly approved items (never private/pending listings).
 * Automatically invalidated on item moderation, edits, deletions, borrows, and swaps.
 */
export const getPublicApprovedItems = cache(
  async (): Promise<PublicItemsResult> => {
    if (!isFirebaseAdminConfigured()) {
      return {
        items: [],
        status: "unconfigured",
      };
    }

    try {
      const items = await getOrSetPublicCache<Item[]>(
        PUBLIC_ITEMS_CACHE_KEY,
        300,
        async () => {
          const db = getAdminDb();
          const snapshot = await db
            .collection("items")
            .where("status", "==", "APPROVED")
            .orderBy("createdAt", "desc")
            .limit(48)
            .get();

          return snapshot.docs
            .filter((doc) => doc.data().isAvailable !== false)
            .map((doc) => {
            const data = doc.data();
            const rawImg =
              typeof data.imageUrl === "string"
                ? data.imageUrl
                : typeof data.image === "string"
                  ? data.image
                  : undefined;

            return {
              id: doc.id,
              slug: typeof data.slug === "string" ? data.slug : doc.id,
              name: typeof data.name === "string" ? data.name : "Untitled Item",
              description:
                typeof data.description === "string" ? data.description : "",
              image: rawImg ? optimizeCloudinaryUrl(rawImg, 720) : undefined,
              location:
                typeof data.location === "string" ? data.location : "Community",
              category:
                typeof data.category === "string" ? data.category : "others",
              type:
                typeof data.listingType === "string"
                  ? data.listingType.toLowerCase()
                  : typeof data.type === "string"
                    ? data.type.toLowerCase()
                    : "lend",
              isAvailable:
                typeof data.isAvailable === "boolean" ? data.isAvailable : true,
              owner:
                typeof data.ownerUsername === "string"
                  ? {
                      id: typeof data.ownerId === "string" ? data.ownerId : "",
                      username: data.ownerUsername,
                    }
                  : undefined,
            };
          });
        }
      );

      return {
        items,
        status: "ready",
      };
    } catch {
      return {
        items: [],
        status: "error",
        errorMessage:
          "We could not reach the community listings right now. Please try again in a moment.",
      };
    }
  }
);
