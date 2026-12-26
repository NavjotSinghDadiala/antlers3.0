import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import { mapRoundDoc } from "@/lib/mystery-box/rounds.server";

/**
 * Strictly Admin-only full round inspection endpoint.
 * Returns participants, contributions, eligibility summary, full allocation mapping,
 * meetup exchanges, and audit logs.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  try {
    await requireAdmin();
    const { roundId } = await context.params;

    const db = getAdminDb();
    const roundSnap = await db.collection("mysteryBoxRounds").doc(roundId).get();
    if (!roundSnap.exists) {
      throw new AppError("Mystery Box round not found.", 404, "ROUND_NOT_FOUND");
    }

    const [partSnap, contribSnap, allocSnap, exSnap, auditSnap] =
      await Promise.all([
        db
          .collection("mysteryBoxParticipants")
          .where("roundId", "==", roundId)
          .limit(300)
          .get(),
        db
          .collection("mysteryBoxContributions")
          .where("roundId", "==", roundId)
          .limit(300)
          .get(),
        db
          .collection("mysteryBoxAllocations")
          .where("roundId", "==", roundId)
          .limit(300)
          .get(),
        db
          .collection("mysteryBoxExchanges")
          .where("roundId", "==", roundId)
          .limit(300)
          .get(),
        db
          .collection("mysteryBoxAuditLogs")
          .where("roundId", "==", roundId)
          .limit(100)
          .get(),
      ]);

    const participants = partSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const contributions = contribSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const allocations = allocSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const exchanges = exSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const auditLogs = auditSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) =>
        String((b as Record<string, unknown>).createdAt ?? "").localeCompare(
          String((a as Record<string, unknown>).createdAt ?? "")
        )
      );

    // Compute eligibility summary cleanly for pre-allocation review
    const approvedByUid = new Map<string, string>();
    for (const c of contributions as Array<Record<string, unknown>>) {
      if (c.status === "APPROVED") {
        approvedByUid.set(String(c.contributorUid), String(c.id));
      }
    }

    const registeredParticipants = (
      participants as Array<Record<string, unknown>>
    ).filter((p) => p.status === "REGISTERED");

    const eligibleUids: string[] = [];
    const excluded: Array<{ uid: string; displayName: string; reason: string }> =
      [];

    for (const p of registeredParticipants) {
      const uid = String(p.uid);
      if (approvedByUid.has(uid)) {
        eligibleUids.push(uid);
      } else {
        const contrib = (
          contributions as Array<Record<string, unknown>>
        ).find((c) => c.contributorUid === uid);
        excluded.push({
          uid,
          displayName: String(p.displayName ?? "Member"),
          reason: !contrib
            ? "No contribution submitted"
            : contrib.status === "REJECTED"
              ? "Contribution rejected (no replacement approved)"
              : "Contribution still pending moderation",
        });
      }
    }

    return apiSuccess({
      round: mapRoundDoc(roundSnap.id, roundSnap.data() ?? {}),
      participants,
      contributions,
      allocations,
      exchanges,
      auditLogs,
      eligibility: {
        registeredCount: registeredParticipants.length,
        approvedContributionCount: approvedByUid.size,
        eligibleCount: eligibleUids.length,
        excluded,
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
