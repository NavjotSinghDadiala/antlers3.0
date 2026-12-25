import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type { Item } from "@/types/item";

export type DiscoveryDataStatus = "ready" | "unconfigured" | "error";

export interface PublicItemsResult {
  items: Item[];
  status: DiscoveryDataStatus;
  errorMessage?: string;
}

/**
 * Server-side read-only loader for APPROVED public listings in Firestore.
 * Never fabricates or returns dummy items when unconfigured or empty.
 */
export async function getPublicApprovedItems(): Promise<PublicItemsResult> {
  if (!isFirebaseAdminConfigured()) {
    return {
      items: [],
      status: "unconfigured",
    };
  }

  try {
    const db = getAdminDb();
    const snapshot = await db
      .collection("items")
      .where("status", "==", "APPROVED")
      .orderBy("createdAt", "desc")
      .limit(48)
      .get();

    const items: Item[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        slug: typeof data.slug === "string" ? data.slug : doc.id,
        name: typeof data.name === "string" ? data.name : "Untitled Item",
        description:
          typeof data.description === "string" ? data.description : "",
        image:
          typeof data.imageUrl === "string"
            ? data.imageUrl
            : typeof data.image === "string"
              ? data.image
              : undefined,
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
