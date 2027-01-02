export type UserRole = "USER" | "MODERATOR" | "ADMIN";

export type UserStatus = "ACTIVE" | "SUSPENDED" | "BANNED";

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  contactNumber?: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type ItemStatus = "PENDING" | "APPROVED" | "REJECTED" | "ARCHIVED";

export type ItemListingType = "LEND" | "DONATE";

export type ItemCategory =
  | "electronics"
  | "books"
  | "tools"
  | "sports_equipment"
  | "musical_instruments"
  | "event_props"
  | "outdoor_gear"
  | "home_essentials"
  | "others";

export interface SharedItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: ItemCategory;
  location: string;
  residence?: string;
  imageUrl: string;
  listingType: ItemListingType;
  status: ItemStatus;
  isAvailable: boolean;
  ownerId: string;
  ownerUsername: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Preserved Borrow & Return State Machine from Antlers 2.0:
 * PENDING -> APPROVED (or REJECTED)
 * APPROVED -> ACTIVE (once both lender & borrower confirm handover)
 * ACTIVE -> RETURN_REQUESTED (borrower initiates)
 * RETURN_REQUESTED -> RETURN_INITIATED (lender approves) or ACTIVE (lender rejects return)
 * RETURN_INITIATED -> RETURNED (once both lender & borrower confirm return)
 */
export type BorrowStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "ACTIVE"
  | "RETURN_REQUESTED"
  | "RETURN_INITIATED"
  | "RETURNED";

export interface BorrowRecord {
  id: string;
  itemId: string;
  itemName: string;
  itemCategory: ItemCategory;
  itemImageUrl?: string;
  borrowerId: string;
  lenderId: string;
  status: BorrowStatus;
  message: string;
  durationDays?: number;
  pickupLocation?: string;
  pickupDatetime?: string;
  deliveryPreference?: string;
  residence?: string;
  lenderConfirmedDelivery: boolean;
  borrowerConfirmedDelivery: boolean;
  lenderConfirmedReturn: boolean;
  borrowerConfirmedReturn: boolean;
  returnNotes?: string;
  preferredReturnTime?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  returnedAt?: string;
}

/**
 * Preserved Event-Based Hidden-Participation Swap Lifecycle from Antlers 2.0
 */
export type SwapEventStatus =
  | "PENDING"
  | "REGISTRATION_OPEN"
  | "REGISTRATION_CLOSED"
  | "ACTIVE"
  | "COMPLETED"
  | "CANCELLED";

export type SwapItemStatus = "PENDING" | "APPROVED" | "REJECTED" | "ASSIGNED";

export type SwapAssignmentStatus =
  | "ASSIGNED"
  | "MEETING_SCHEDULED"
  | "DELIVERED"
  | "COMPLETED";

export interface SwapEvent {
  id: string;
  name: string;
  description: string;
  status: SwapEventStatus;
  isWeekly: boolean;
  scheduledDay?: string;
  location?: string;
  registrationDeadline?: string;
  maxParticipants: number;
  approvedParticipantCount: number;
  startDate?: string;
  endDate?: string;
  createdAt: string;
}

export interface SwapItem {
  id: string;
  eventId: string;
  ownerId: string;
  name: string;
  description: string;
  category: string;
  condition: string;
  imageUrl: string;
  status: SwapItemStatus;
  isPrivate: boolean;
  recipientId?: string;
  rejectionReason?: string;
  createdAt: string;
}

export interface SwapAssignment {
  id: string;
  eventId: string;
  itemId: string;
  giverId: string;
  receiverId: string;
  status: SwapAssignmentStatus;
  meetingLink?: string;
  meetingTime?: string;
  meetingScheduled: boolean;
  assignedAt: string;
  confirmedAt?: string;
}
