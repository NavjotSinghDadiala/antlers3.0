import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/rbac";
import { getUserMysteryBoxState } from "@/lib/mystery-box/rounds.server";

/**
 * Recipient-only reveal endpoint.
 * Strictly returns ONLY the authenticated recipient's allocated item.
 * Contributor identity is NEVER included until exchangeStatus === "COMPLETED".
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  try {
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { roundId } = await context.params;

    const state = await getUserMysteryBoxState(roundId, session.uid);
    if (!state) {
      throw new AppError("Mystery Box round not found.", 404, "ROUND_NOT_FOUND");
    }

    if (!state.round.allocationLocked) {
      throw new AppError(
        "Random allocation has not been generated for this round yet.",
        409,
        "NOT_ALLOCATED_YET"
      );
    }

    if (!state.reveal) {
      throw new AppError(
        "No Mystery Box allocation found for your account in this round.",
        403,
        "NO_ALLOCATION_FOR_USER"
      );
    }

    return apiSuccess(state.reveal);
  } catch (error) {
    return apiError(error);
  }
}
