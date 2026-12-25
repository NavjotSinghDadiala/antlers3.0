import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type { SwapEvent } from "@/types/domain";

export interface PublicSwapEventsResult {
  events: SwapEvent[];
  status: "ready" | "unconfigured" | "error";
}

/**
 * Server-side read-only loader for public Swap Events in Firestore.
 * Never fabricates events or participant counts.
 */
export async function getPublicSwapEvents(): Promise<PublicSwapEventsResult> {
  if (!isFirebaseAdminConfigured()) {
    return { events: [], status: "unconfigured" };
  }

  try {
    const db = getAdminDb();
    const snapshot = await db
      .collection("swapEvents")
      .orderBy("createdAt", "desc")
      .limit(12)
      .get();

    const events: SwapEvent[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: typeof data.name === "string" ? data.name : "Community Swap Event",
        description:
          typeof data.description === "string" ? data.description : "",
        status:
          typeof data.status === "string"
            ? (data.status as SwapEvent["status"])
            : "PENDING",
        isWeekly: Boolean(data.isWeekly),
        scheduledDay:
          typeof data.scheduledDay === "string" ? data.scheduledDay : undefined,
        maxParticipants:
          typeof data.maxParticipants === "number" ? data.maxParticipants : 0,
        approvedParticipantCount:
          typeof data.approvedParticipantCount === "number"
            ? data.approvedParticipantCount
            : 0,
        startDate:
          typeof data.startDate === "string" ? data.startDate : undefined,
        endDate: typeof data.endDate === "string" ? data.endDate : undefined,
        createdAt:
          typeof data.createdAt === "string" ? data.createdAt : "",
      };
    });

    return { events, status: "ready" };
  } catch {
    return { events: [], status: "error" };
  }
}
