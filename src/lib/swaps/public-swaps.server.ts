import { cache } from "react";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { getOrSetPublicCache } from "@/lib/integrations/redis";
import type { SwapEvent } from "@/types/domain";

export interface PublicSwapEventsResult {
  events: SwapEvent[];
  status: "ready" | "unconfigured" | "error";
}

export const PUBLIC_SWAP_EVENTS_CACHE_KEY = "antlers3:public:swap-events";

/**
 * Server-side read-only loader for public Swap Event metadata in Firestore.
 * Uses React.cache + fail-open Upstash Redis (60s TTL).
 * Strictly caches ONLY public event metadata — NEVER private participant registrations.
 */
export const getPublicSwapEvents = cache(
  async (): Promise<PublicSwapEventsResult> => {
    if (!isFirebaseAdminConfigured()) {
      return { events: [], status: "unconfigured" };
    }

    try {
      const events = await getOrSetPublicCache<SwapEvent[]>(
        PUBLIC_SWAP_EVENTS_CACHE_KEY,
        300,
        async () => {
          const db = getAdminDb();
          const snapshot = await db
            .collection("swapEvents")
            .orderBy("createdAt", "desc")
            .limit(12)
            .get();

          return snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
              id: doc.id,
              name:
                typeof data.name === "string"
                  ? data.name
                  : "Community Swap Event",
              description:
                typeof data.description === "string" ? data.description : "",
              status:
                typeof data.status === "string"
                  ? (data.status as SwapEvent["status"])
                  : "PENDING",
              isWeekly: Boolean(data.isWeekly),
              scheduledDay:
                typeof data.scheduledDay === "string"
                  ? data.scheduledDay
                  : undefined,
              location:
                typeof data.location === "string" ? data.location : undefined,
              registrationDeadline:
                typeof data.registrationDeadline === "string"
                  ? data.registrationDeadline
                  : undefined,
              maxParticipants:
                typeof data.maxParticipants === "number"
                  ? data.maxParticipants
                  : 0,
              approvedParticipantCount:
                typeof data.approvedParticipantCount === "number"
                  ? data.approvedParticipantCount
                  : 0,
              startDate:
                typeof data.startDate === "string" ? data.startDate : undefined,
              endDate:
                typeof data.endDate === "string" ? data.endDate : undefined,
              createdAt:
                typeof data.createdAt === "string" ? data.createdAt : "",
            };
          });
        }
      );

      return { events, status: "ready" };
    } catch {
      return { events: [], status: "error" };
    }
  }
);
