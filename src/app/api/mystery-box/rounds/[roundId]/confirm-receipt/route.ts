import { assertSameOrigin } from "@/lib/api/origin";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import { createNotification } from "@/lib/notifications/notify.server";

/**
 * Recipient confirms physical receipt of their distributed Mystery Box item.
 * Only after this atomic confirmation transitions the exchange to COMPLETED
 * is the contributor's identity revealed to the recipient.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    await enforceRateLimit({
      scope: "mb-confirm-receipt",
      identifier: session.uid,
      limit: 15,
      windowSeconds: 600,
    });
    const { roundId } = await context.params;

    const db = getAdminDb();
    const exchangeId = `${roundId}_${session.uid}`;
    const exchangeRef = db.collection("mysteryBoxExchanges").doc(exchangeId);
    const now = new Date().toISOString();

    const outcome = await db.runTransaction(async (tx) => {
      const exSnap = await tx.get(exchangeRef);
      if (!exSnap.exists) {
        throw new AppError(
          "No Mystery Box exchange record found for your account.",
          404,
          "EXCHANGE_NOT_FOUND"
        );
      }

      const ex = exSnap.data() ?? {};
      if (ex.recipientUid !== session.uid) {
        throw new AppError(
          "Only the allocated recipient can confirm receipt.",
          403,
          "RECIPIENT_ONLY"
        );
      }

      if (ex.status === "COMPLETED") {
        throw new AppError(
          "You have already confirmed receipt of this Mystery Box.",
          409,
          "ALREADY_CONFIRMED"
        );
      }

      if (ex.status !== "DISTRIBUTED") {
        throw new AppError(
          "Receipt can only be confirmed after an administrator distributes your item at the meetup.",
          400,
          "NOT_DISTRIBUTED_YET"
        );
      }

      const contribRef = db
        .collection("mysteryBoxContributions")
        .doc(String(ex.contributionId));
      const contribSnap = await tx.get(contribRef);
      const cd = contribSnap.exists ? contribSnap.data() ?? {} : {};

      tx.update(exchangeRef, {
        status: "COMPLETED",
        recipientConfirmedAt: now,
        updatedAt: now,
      });

      const auditRef = db.collection("mysteryBoxAuditLogs").doc();
      tx.set(auditRef, {
        roundId,
        action: "RECIPIENT_CONFIRMED_RECEIPT",
        actorUid: session.uid,
        exchangeId,
        anonymousCode: String(ex.anonymousCode ?? ""),
        createdAt: now,
      });

      return {
        exchangeId,
        contributorUid: String(ex.contributorUid),
        contributorName: String(cd.contributorName ?? "Community Member"),
        contributorEmail:
          typeof cd.contributorEmail === "string"
            ? cd.contributorEmail
            : undefined,
        itemName: String(cd.itemName ?? "Mystery Item"),
      };
    });

    await Promise.all([
      createNotification({
        userId: session.uid,
        title: "Secret Contributor Revealed!",
        body: `Your Mystery Box ("${outcome.itemName}") was contributed by ${outcome.contributorName}!`,
        href: `/games/mystery-box/${roundId}/reveal`,
        eventKey: `mb_reveal_identity:${exchangeId}`,
        category: "Mystery Box",
        statusLabel: "Revealed",
        statusTone: "success",
        ctaLabel: "View Mystery Reveal",
        details: [
          { label: "Mystery Item", value: outcome.itemName },
          { label: "Contributed By", value: outcome.contributorName },
          { label: "Status", value: "Receipt Confirmed" },
        ],
      }),
      createNotification({
        userId: outcome.contributorUid,
        title: "Your Mystery Gift Was Received!",
        body: `Your contributed item "${outcome.itemName}" has been received and confirmed at the meetup.`,
        href: `/games/mystery-box/${roundId}/my-box`,
        eventKey: `mb_gift_received:${exchangeId}`,
        emailTo: outcome.contributorEmail,
        emailSubject: `Antlers Mystery Box — Your gift "${outcome.itemName}" was received!`,
        category: "Mystery Box",
        statusLabel: "Completed",
        statusTone: "success",
        ctaLabel: "View My Box",
        details: [
          { label: "Your Gift", value: outcome.itemName },
          { label: "Status", value: "Received & Confirmed" },
        ],
      }),
    ]);

    return apiSuccess(
      {
        status: "COMPLETED",
        contributorRevealed: true,
        contributorName: outcome.contributorName,
        recipientConfirmedAt: now,
      },
      "Receipt confirmed! Your secret contributor has been revealed."
    );
  } catch (error) {
    return apiError(error);
  }
}
