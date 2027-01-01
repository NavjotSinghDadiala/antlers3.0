import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  commitCacheInvalidationInTx,
  prepareCacheInvalidationInTx,
} from "@/lib/integrations/cache-outbox.server";
import { invalidatePublicCache } from "@/lib/integrations/redis";
import { createNotification } from "@/lib/notifications/notify.server";
import { PUBLIC_SWAP_EVENTS_CACHE_KEY } from "@/lib/swaps/public-swaps.server";

export async function POST(
  request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { eventId } = await context.params;

    const db = getAdminDb();
    const eventRef = db.collection("swapEvents").doc(eventId);
    const regRef = eventRef.collection("registrations").doc(session.uid);
    const now = new Date().toISOString();

    const result = await db.runTransaction(async (tx) => {
      const [eventSnap, regSnap, outboxIntent] = await Promise.all([
        tx.get(eventRef),
        tx.get(regRef),
        prepareCacheInvalidationInTx(tx, PUBLIC_SWAP_EVENTS_CACHE_KEY),
      ]);

      if (!eventSnap.exists) {
        throw new AppError("Swap event not found.", 404, "EVENT_NOT_FOUND");
      }

      const ev = eventSnap.data() ?? {};
      const status = String(ev.status ?? "PENDING").toUpperCase();
      if (status !== "REGISTRATION_OPEN") {
        throw new AppError(
          "Registration is not currently open for this event.",
          400,
          "REGISTRATION_CLOSED"
        );
      }

      if (
        typeof ev.registrationDeadline === "string" &&
        ev.registrationDeadline.trim()
      ) {
        const deadlineMs = Date.parse(ev.registrationDeadline);
        if (!Number.isNaN(deadlineMs) && Date.now() > deadlineMs) {
          throw new AppError(
            "The registration deadline for this swap event has passed.",
            400,
            "REGISTRATION_DEADLINE_PASSED"
          );
        }
      }

      if (regSnap.exists && regSnap.data()?.status === "REGISTERED") {
        throw new AppError(
          "You are already registered for this swap event.",
          409,
          "ALREADY_REGISTERED"
        );
      }

      const maxParticipants = Number(ev.maxParticipants ?? 0);
      const currentCount = Number(ev.approvedParticipantCount ?? 0);
      if (maxParticipants > 0 && currentCount >= maxParticipants) {
        throw new AppError(
          "This swap event has reached maximum participant capacity.",
          409,
          "EVENT_FULL"
        );
      }

      tx.set(regRef, {
        uid: session.uid,
        displayName: session.displayName,
        email: session.email,
        eventId,
        eventName: String(ev.name ?? "Swap Event"),
        status: "REGISTERED",
        registeredAt: now,
        updatedAt: now,
      });

      tx.update(eventRef, {
        approvedParticipantCount: currentCount + 1,
        updatedAt: now,
      });
      const outboxVersion = commitCacheInvalidationInTx(tx, outboxIntent, now);

      return {
        eventId,
        eventName: String(ev.name ?? "Swap Event"),
        location: typeof ev.location === "string" ? ev.location : undefined,
        scheduledDay: typeof ev.scheduledDay === "string" ? ev.scheduledDay : undefined,
        count: currentCount + 1,
        prevEventUpdatedAt: String(ev.updatedAt ?? "init"),
        outboxVersion,
      };
    });

    await createNotification({
      userId: session.uid,
      title: "Registered for Swap Event",
      body: `You are registered for "${result.eventName}".`,
      href: "/swap-events",
      eventKey: `event_reg:${eventId}:${session.uid}:${result.prevEventUpdatedAt}`,
      emailTo: session.email,
      emailSubject: `Antlers — Registered for ${result.eventName}`,
      category: "Swap Events",
      statusLabel: "Registered",
      statusTone: "success",
      ctaLabel: "View Swap Events",
      details: [
        { label: "Event", value: result.eventName },
        ...(result.scheduledDay ? [{ label: "Schedule", value: result.scheduledDay }] : []),
        ...(result.location ? [{ label: "Location", value: result.location }] : []),
        { label: "Status", value: "Registered" },
      ],
    });

    await invalidatePublicCache(PUBLIC_SWAP_EVENTS_CACHE_KEY, {
      expectedOutboxVersion: result.outboxVersion,
    });

    return apiSuccess(result, "Registered for swap event.", 201);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { eventId } = await context.params;

    const db = getAdminDb();
    const eventRef = db.collection("swapEvents").doc(eventId);
    const regRef = eventRef.collection("registrations").doc(session.uid);
    const now = new Date().toISOString();

    const cancelOutcome = await db.runTransaction(async (tx) => {
      const [eventSnap, regSnap, outboxIntent] = await Promise.all([
        tx.get(eventRef),
        tx.get(regRef),
        prepareCacheInvalidationInTx(tx, PUBLIC_SWAP_EVENTS_CACHE_KEY),
      ]);

      if (!eventSnap.exists) {
        throw new AppError("Swap event not found.", 404, "EVENT_NOT_FOUND");
      }

      if (!regSnap.exists || regSnap.data()?.status !== "REGISTERED") {
        throw new AppError("You are not registered for this event.", 404, "NOT_REGISTERED");
      }

      const ev = eventSnap.data() ?? {};
      const regData = regSnap.data() ?? {};
      const currentCount = Math.max(0, Number(ev.approvedParticipantCount ?? 0) - 1);

      tx.delete(regRef);
      tx.update(eventRef, {
        approvedParticipantCount: currentCount,
        updatedAt: now,
      });
      const outboxVersion = commitCacheInvalidationInTx(tx, outboxIntent, now);
      return {
        outboxVersion,
        eventName: String(ev.name ?? "Swap Event"),
        registeredAtKey: String(regData.registeredAt ?? regData.updatedAt ?? "current"),
      };
    });

    await invalidatePublicCache(PUBLIC_SWAP_EVENTS_CACHE_KEY, {
      expectedOutboxVersion: cancelOutcome.outboxVersion,
    });

    await createNotification({
      userId: session.uid,
      title: "Swap Event Registration Cancelled",
      body: `Your registration for "${cancelOutcome.eventName}" has been cancelled.`,
      href: "/swap-events",
      eventKey: `event_reg_cancel:${eventId}:${session.uid}:${cancelOutcome.registeredAtKey}`,
      emailTo: session.email,
      emailSubject: `Antlers — Registration cancelled: ${cancelOutcome.eventName}`,
      category: "Swap Events",
      statusLabel: "Cancelled",
      statusTone: "danger",
      ctaLabel: "Browse Swap Events",
      details: [
        { label: "Event", value: cancelOutcome.eventName },
        { label: "Status", value: "Registration Cancelled" },
      ],
    });

    return apiSuccess({ eventId, registered: false }, "Registration cancelled.");
  } catch (error) {
    return apiError(error);
  }
}
