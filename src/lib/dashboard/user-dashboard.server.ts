import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { getPublicSwapEvents } from "@/lib/swaps/public-swaps.server";
import type { BorrowRecord, SharedItem, SwapEvent, SwapItem } from "@/types/domain";

export interface UserNotificationItem {
  id: string;
  title: string;
  body: string;
  href?: string;
  isRead: boolean;
  createdAt: string;
}

export interface UserSwapProposal {
  id: string;
  direction: "incoming" | "outgoing";
  status: string;
  offeredItemName: string;
  targetItemName: string;
  offeredItemImage?: string;
  targetItemImage?: string;
  counterpartyName: string;
  updatedAt: string;
}

export interface UserDashboardData {
  profile: {
    displayName: string;
    email: string;
    photoURL: string | null;
    contactNumber: string | null;
    createdAt: string | null;
    legacyUserId: string | null;
  };
  myListings: SharedItem[];
  myDonations: SharedItem[];
  myBorrowings: BorrowRecord[];
  incomingRequests: BorrowRecord[];
  mySwapItems: SwapItem[];
  mySwapProposals: UserSwapProposal[];
  upcomingSwapEvents: SwapEvent[];
  notifications: UserNotificationItem[];
}

function safeString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

export async function getUserDashboardData(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
}): Promise<UserDashboardData> {
  const empty: UserDashboardData = {
    profile: {
      displayName: params.displayName,
      email: params.email,
      photoURL: params.photoURL,
      contactNumber: null,
      createdAt: null,
      legacyUserId: null,
    },
    myListings: [],
    myDonations: [],
    myBorrowings: [],
    incomingRequests: [],
    mySwapItems: [],
    mySwapProposals: [],
    upcomingSwapEvents: [],
    notifications: [],
  };

  if (!isFirebaseAdminConfigured()) {
    return empty;
  }

  const db = getAdminDb();

  const [
    userSnap,
    itemsSnap,
    borrowerSnap,
    lenderSnap,
    swapItemsSnap,
    outgoingSwapsSnap,
    incomingSwapsSnap,
    publicSwapEventsResult,
    notificationsSnap,
  ] = await Promise.all([
    db.collection("users").doc(params.uid).get().catch(() => null),
    db.collection("items").where("ownerId", "==", params.uid).limit(50).get().catch(() => null),
    db.collection("borrows").where("borrowerId", "==", params.uid).limit(50).get().catch(() => null),
    db.collection("borrows").where("lenderId", "==", params.uid).limit(50).get().catch(() => null),
    db.collection("swapItems").where("ownerId", "==", params.uid).limit(30).get().catch(() => null),
    db.collection("swaps").where("proposerId", "==", params.uid).limit(30).get().catch(() => null),
    db.collection("swaps").where("recipientId", "==", params.uid).limit(30).get().catch(() => null),
    getPublicSwapEvents().catch(() => ({ events: [] as SwapEvent[], status: "error" as const })),
    db.collection("notifications").where("userId", "==", params.uid).limit(20).get().catch(() => null),
  ]);

  const uData = userSnap?.exists ? userSnap.data() ?? {} : {};
  const allOwnedItems: SharedItem[] = (itemsSnap?.docs ?? []).map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      slug: safeString(d.slug, doc.id),
      name: safeString(d.name, "Untitled Item"),
      description: safeString(d.description),
      category: (safeString(d.category, "others") as SharedItem["category"]),
      location: safeString(d.location, "Community"),
      imageUrl: safeString(d.imageUrl),
      listingType: safeString(d.listingType, "LEND").toUpperCase() === "DONATE" ? "DONATE" : "LEND",
      status: (safeString(d.status, "PENDING").toUpperCase() as SharedItem["status"]),
      isAvailable: typeof d.isAvailable === "boolean" ? d.isAvailable : true,
      ownerId: safeString(d.ownerId, params.uid),
      ownerUsername: safeString(d.ownerUsername, params.displayName),
      rejectionReason: typeof d.rejectionReason === "string" ? d.rejectionReason : undefined,
      createdAt: safeString(d.createdAt),
      updatedAt: safeString(d.updatedAt),
    };
  });

  // Build a lightweight read-only map of itemId -> imageUrl for borrow records
  const itemImageMap = new Map<string, string>();
  for (const item of allOwnedItems) {
    if (item.imageUrl) {
      itemImageMap.set(item.id, item.imageUrl);
    }
  }

  const borrowDocs = [
    ...(borrowerSnap?.docs ?? []),
    ...(lenderSnap?.docs ?? []),
  ];
  const missingItemIds = Array.from(
    new Set(
      borrowDocs
        .map((doc) => safeString(doc.data().itemId))
        .filter((id) => Boolean(id) && !itemImageMap.has(id))
    )
  ).slice(0, 50);

  if (missingItemIds.length > 0) {
    const itemRefs = missingItemIds.map((id) => db.collection("items").doc(id));
    const fetchedSnaps = await db.getAll(...itemRefs).catch(() => []);
    for (const snap of fetchedSnaps) {
      if (!snap.exists) continue;
      const d = snap.data() ?? {};
      const img =
        typeof d.imageUrl === "string" && d.imageUrl.trim()
          ? d.imageUrl.trim()
          : Array.isArray(d.images) &&
              typeof (d.images as Array<{ secureUrl?: string }>)[0]?.secureUrl === "string"
            ? (d.images as Array<{ secureUrl?: string }>)[0].secureUrl
            : "";
      if (img) {
        itemImageMap.set(snap.id, img);
      }
    }
  }

  const mapBorrow = (doc: FirebaseFirestore.QueryDocumentSnapshot): BorrowRecord => {
    const d = doc.data();
    const itemId = safeString(d.itemId);
    const storedImg = safeString(d.itemImageUrl);
    return {
      id: doc.id,
      itemId,
      itemName: safeString(d.itemName, "Shared Item"),
      itemCategory: safeString(d.itemCategory, "others") as BorrowRecord["itemCategory"],
      itemImageUrl: storedImg || itemImageMap.get(itemId) || undefined,
      borrowerId: safeString(d.borrowerId),
      lenderId: safeString(d.lenderId),
      status: safeString(d.status, "PENDING").toUpperCase() as BorrowRecord["status"],
      message: safeString(d.message),
      durationDays: typeof d.durationDays === "number" ? d.durationDays : undefined,
      pickupLocation: typeof d.pickupLocation === "string" ? d.pickupLocation : undefined,
      lenderConfirmedDelivery: Boolean(d.lenderConfirmedDelivery),
      borrowerConfirmedDelivery: Boolean(d.borrowerConfirmedDelivery),
      lenderConfirmedReturn: Boolean(d.lenderConfirmedReturn),
      borrowerConfirmedReturn: Boolean(d.borrowerConfirmedReturn),
      createdAt: safeString(d.createdAt),
      updatedAt: safeString(d.updatedAt),
    };
  };

  const mySwapItems: SwapItem[] = (swapItemsSnap?.docs ?? []).map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      eventId: safeString(d.eventId),
      ownerId: safeString(d.ownerId, params.uid),
      name: safeString(d.name, "Swap Item"),
      description: safeString(d.description),
      category: safeString(d.category, "others"),
      condition: safeString(d.condition, "Good"),
      imageUrl: safeString(d.imageUrl),
      status: safeString(d.status, "PENDING").toUpperCase() as SwapItem["status"],
      isPrivate: Boolean(d.isPrivate),
      createdAt: safeString(d.createdAt),
    };
  });

  const upcomingSwapEvents: SwapEvent[] = publicSwapEventsResult.events.slice(0, 6);

  const mySwapProposals: UserSwapProposal[] = [
    ...(incomingSwapsSnap?.docs ?? []).map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        direction: "incoming" as const,
        status: safeString(d.status, "PENDING"),
        offeredItemName: safeString(d.offeredItemName, "Item"),
        targetItemName: safeString(d.targetItemName, "Item"),
        offeredItemImage: safeString(d.offeredItemImage) || undefined,
        targetItemImage: safeString(d.targetItemImage) || undefined,
        counterpartyName: safeString(d.proposerName, "Member"),
        updatedAt: safeString(d.updatedAt),
      };
    }),
    ...(outgoingSwapsSnap?.docs ?? []).map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        direction: "outgoing" as const,
        status: safeString(d.status, "PENDING"),
        offeredItemName: safeString(d.offeredItemName, "Item"),
        targetItemName: safeString(d.targetItemName, "Item"),
        offeredItemImage: safeString(d.offeredItemImage) || undefined,
        targetItemImage: safeString(d.targetItemImage) || undefined,
        counterpartyName: safeString(d.recipientName, "Member"),
        updatedAt: safeString(d.updatedAt),
      };
    }),
  ];

  const notifications: UserNotificationItem[] = (notificationsSnap?.docs ?? []).map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      title: safeString(d.title, "Notification"),
      body: safeString(d.body || d.message),
      href: typeof d.href === "string" ? d.href : undefined,
      isRead: Boolean(d.isRead),
      createdAt: safeString(d.createdAt),
    };
  });

  return {
    profile: {
      displayName: safeString(uData.displayName, params.displayName),
      email: safeString(uData.email, params.email),
      photoURL: (typeof uData.photoURL === "string" ? uData.photoURL : params.photoURL) ?? null,
      contactNumber: typeof uData.contactNumber === "string" ? uData.contactNumber : null,
      createdAt: typeof uData.createdAt === "string" ? uData.createdAt : null,
      legacyUserId: typeof uData.legacyUserId === "string" ? uData.legacyUserId : null,
    },
    myListings: allOwnedItems.filter((i) => i.listingType === "LEND"),
    myDonations: allOwnedItems.filter((i) => i.listingType === "DONATE"),
    myBorrowings: (borrowerSnap?.docs ?? []).map(mapBorrow),
    incomingRequests: (lenderSnap?.docs ?? []).map(mapBorrow),
    mySwapItems,
    mySwapProposals,
    upcomingSwapEvents,
    notifications,
  };
}
