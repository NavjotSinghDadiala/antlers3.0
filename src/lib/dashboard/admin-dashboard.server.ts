import {
  ADMIN_GRANTS_COLLECTION,
  isAllowlistedAdminEmail,
} from "@/lib/auth/admin-allowlist.server";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { isBrevoConfigured } from "@/lib/integrations/brevo";
import { isCloudinaryConfigured } from "@/lib/integrations/cloudinary";
import { isRedisConfigured } from "@/lib/integrations/redis";
import type { BorrowRecord, SharedItem, SwapEvent, UserRole, UserStatus } from "@/types/domain";

export interface AdminUserSummary {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  role: UserRole;
  status: UserStatus;
  isAllowlistedAdmin: boolean;
  createdAt: string;
  lastLoginAt: string;
}

export interface AdminGrantSummary {
  email: string;
  grantedByEmail: string;
  grantedAt: string;
}

export interface AdminDashboardData {
  users: AdminUserSummary[];
  adminGrants: AdminGrantSummary[];
  items: SharedItem[];
  swapEvents: SwapEvent[];
  borrows: BorrowRecord[];
  services: {
    firebaseAdmin: boolean;
    cloudinary: boolean;
    upstashRedis: boolean;
    brevo: boolean;
  };
}

function safeStr(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const services = {
    firebaseAdmin: isFirebaseAdminConfigured(),
    cloudinary: isCloudinaryConfigured(),
    upstashRedis: isRedisConfigured(),
    brevo: isBrevoConfigured(),
  };

  if (!services.firebaseAdmin) {
    return { users: [], adminGrants: [], items: [], swapEvents: [], borrows: [], services };
  }

  const db = getAdminDb();

  const [usersSnap, grantsSnap, itemsSnap, eventsSnap, borrowsSnap] = await Promise.all([
    db.collection("users").limit(100).get().catch(() => null),
    db.collection(ADMIN_GRANTS_COLLECTION).limit(100).get().catch(() => null),
    db.collection("items").limit(100).get().catch(() => null),
    db.collection("swapEvents").orderBy("createdAt", "desc").limit(30).get().catch(() => null),
    db.collection("borrows").limit(50).get().catch(() => null),
  ]);

  const adminGrants: AdminGrantSummary[] = (grantsSnap?.docs ?? [])
    .filter((doc) => doc.data()?.active !== false)
    .map((doc) => {
      const d = doc.data();
      return {
        email: safeStr(d.emailLower).trim().toLowerCase(),
        grantedByEmail: safeStr(d.grantedByEmail),
        grantedAt: safeStr(d.grantedAt),
      };
    })
    .filter((g) => Boolean(g.email));

  const grantedEmails = new Set(adminGrants.map((g) => g.email));

  const users: AdminUserSummary[] = (usersSnap?.docs ?? []).map((doc) => {
    const d = doc.data();
    const email = safeStr(d.email).trim().toLowerCase();
    const allowlisted = isAllowlistedAdminEmail(email);
    const hasGrant = grantedEmails.has(email);
    return {
      uid: doc.id,
      displayName: safeStr(d.displayName || d.username, email.split("@")[0] || "Member"),
      email,
      photoURL: typeof d.photoURL === "string" ? d.photoURL : null,
      role: allowlisted || hasGrant ? "ADMIN" : (safeStr(d.role, "USER").toUpperCase() as UserRole),
      status: safeStr(d.status, "ACTIVE").toUpperCase() as UserStatus,
      isAllowlistedAdmin: allowlisted,
      createdAt: safeStr(d.createdAt),
      lastLoginAt: safeStr(d.lastLoginAt),
    };
  });

  const items: SharedItem[] = (itemsSnap?.docs ?? []).map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      slug: safeStr(d.slug, doc.id),
      name: safeStr(d.name, "Untitled Listing"),
      description: safeStr(d.description),
      category: safeStr(d.category, "others") as SharedItem["category"],
      location: safeStr(d.location, "Community"),
      imageUrl: safeStr(d.imageUrl),
      listingType: safeStr(d.listingType, "LEND").toUpperCase() === "DONATE" ? "DONATE" : "LEND",
      status: safeStr(d.status, "PENDING").toUpperCase() as SharedItem["status"],
      isAvailable: typeof d.isAvailable === "boolean" ? d.isAvailable : true,
      ownerId: safeStr(d.ownerId),
      ownerUsername: safeStr(d.ownerUsername, "Member"),
      rejectionReason: typeof d.rejectionReason === "string" ? d.rejectionReason : undefined,
      createdAt: safeStr(d.createdAt),
      updatedAt: safeStr(d.updatedAt),
    };
  });

  const swapEvents: SwapEvent[] = (eventsSnap?.docs ?? []).map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      name: safeStr(d.name, "Swap Event"),
      description: safeStr(d.description),
      status: safeStr(d.status, "PENDING").toUpperCase() as SwapEvent["status"],
      isWeekly: Boolean(d.isWeekly),
      scheduledDay: typeof d.scheduledDay === "string" ? d.scheduledDay : undefined,
      maxParticipants: typeof d.maxParticipants === "number" ? d.maxParticipants : 0,
      approvedParticipantCount:
        typeof d.approvedParticipantCount === "number" ? d.approvedParticipantCount : 0,
      createdAt: safeStr(d.createdAt),
    };
  });

  const borrows: BorrowRecord[] = (borrowsSnap?.docs ?? []).map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      itemId: safeStr(d.itemId),
      itemName: safeStr(d.itemName, "Shared Item"),
      itemCategory: safeStr(d.itemCategory, "others") as BorrowRecord["itemCategory"],
      borrowerId: safeStr(d.borrowerId),
      lenderId: safeStr(d.lenderId),
      status: safeStr(d.status, "PENDING").toUpperCase() as BorrowRecord["status"],
      message: safeStr(d.message),
      lenderConfirmedDelivery: Boolean(d.lenderConfirmedDelivery),
      borrowerConfirmedDelivery: Boolean(d.borrowerConfirmedDelivery),
      lenderConfirmedReturn: Boolean(d.lenderConfirmedReturn),
      borrowerConfirmedReturn: Boolean(d.borrowerConfirmedReturn),
      createdAt: safeStr(d.createdAt),
      updatedAt: safeStr(d.updatedAt),
    };
  });

  return { users, adminGrants, items, swapEvents, borrows, services };
}
