import type { ItemCategory } from "@/types/domain";

export type MysteryBoxRoundStatus =
  | "DRAFT"
  | "REGISTRATION_OPEN"
  | "CONTRIBUTION_CLOSED"
  | "ALLOCATED"
  | "MEETUP_ACTIVE"
  | "COMPLETED"
  | "CANCELLED";

export type MysteryBoxContributionStatus = "PENDING" | "APPROVED" | "REJECTED";

export type MysteryBoxExchangeStatus =
  | "AWAITING_COLLECTION"
  | "ITEM_COLLECTED"
  | "DISTRIBUTED"
  | "COMPLETED"
  | "EXCEPTION";

export type MysteryBoxExceptionType =
  | "CONTRIBUTOR_NO_SHOW"
  | "RECIPIENT_NO_SHOW"
  | "ITEM_MISSING"
  | "ITEM_DAMAGED"
  | "ITEM_MISMATCH"
  | "INCORRECT_DISTRIBUTION"
  | "RECIPIENT_REFUSED"
  | "CHECKIN_CORRECTION";

export interface MysteryBoxRound {
  id: string;
  title: string;
  description: string;
  coverImageUrl?: string;
  status: MysteryBoxRoundStatus;
  registrationOpensAt?: string;
  registrationClosesAt: string;
  contributionDeadline: string;
  meetupDate: string;
  meetupLocation: string;
  meetupVenueDetails?: string;
  maxParticipants: number;
  participantCount: number;
  approvedContributionCount: number;
  rules?: string;
  allocationLocked: boolean;
  allocatedAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MysteryBoxParticipant {
  id: string;
  roundId: string;
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  status: "REGISTERED" | "WITHDRAWN";
  checkedInAt?: string;
  checkedInBy?: string;
  registeredAt: string;
  updatedAt: string;
}

export interface MysteryBoxContributionImage {
  secureUrl: string;
  publicId: string;
}

export interface MysteryBoxContribution {
  id: string;
  roundId: string;
  contributorUid: string;
  contributorName: string;
  contributorEmail: string;
  itemName: string;
  description: string;
  category: ItemCategory;
  condition: string;
  images: MysteryBoxContributionImage[];
  adminNotes?: string;
  status: MysteryBoxContributionStatus;
  moderationNotes?: string;
  moderatedBy?: string;
  moderatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Internal server-only allocation record. NEVER send directly to non-admin clients.
 */
export interface MysteryBoxAllocation {
  id: string;
  roundId: string;
  recipientUid: string;
  contributorUid: string;
  contributionId: string;
  anonymousCode: string;
  createdAt: string;
}

export interface MysteryBoxExchange {
  id: string;
  roundId: string;
  allocationId: string;
  anonymousCode: string;
  contributorUid: string;
  recipientUid: string;
  contributionId: string;
  status: MysteryBoxExchangeStatus;
  collectedAt?: string;
  collectedBy?: string;
  distributedAt?: string;
  distributedBy?: string;
  recipientConfirmedAt?: string;
  exceptionType?: MysteryBoxExceptionType;
  exceptionNotes?: string;
  updatedAt: string;
}

/**
 * Safe recipient-facing reveal payload. Contributor identity fields are
 * strictly omitted on the server until `exchangeStatus === "COMPLETED"`.
 */
export interface RecipientMysteryReveal {
  roundId: string;
  roundTitle: string;
  meetupDate: string;
  meetupLocation: string;
  meetupVenueDetails?: string;
  anonymousCode: string;
  itemName: string;
  description: string;
  category: ItemCategory;
  condition: string;
  images: MysteryBoxContributionImage[];
  exchangeStatus: MysteryBoxExchangeStatus;
  collectedAt?: string;
  distributedAt?: string;
  recipientConfirmedAt?: string;
  contributorRevealed: boolean;
  /** Strictly populated ONLY when exchangeStatus === "COMPLETED" */
  contributorName?: string;
}
