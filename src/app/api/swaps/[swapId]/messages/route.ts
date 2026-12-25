import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";

const sendMessageSchema = z.object({
  text: z.string().trim().min(1).max(1000),
});

async function assertSwapParticipant(swapId: string, uid: string) {
  const db = getAdminDb();
  const snap = await db.collection("swaps").doc(swapId).get();
  if (!snap.exists) {
    throw new AppError("Swap conversation not found.", 404, "SWAP_NOT_FOUND");
  }
  const d = snap.data() ?? {};
  if (d.proposerId !== uid && d.recipientId !== uid) {
    throw new AppError(
      "Only swap participants can access this conversation.",
      403,
      "CONVERSATION_FORBIDDEN"
    );
  }
  return db;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ swapId: string }> }
) {
  try {
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { swapId } = await context.params;
    const db = await assertSwapParticipant(swapId, session.uid);

    const snap = await db
      .collection("swaps")
      .doc(swapId)
      .collection("messages")
      .orderBy("createdAt", "asc")
      .limit(100)
      .get();

    const messages = snap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        senderId: String(d.senderId ?? ""),
        senderName: String(d.senderName ?? "Member"),
        text: String(d.text ?? ""),
        createdAt: String(d.createdAt ?? ""),
      };
    });

    return apiSuccess({ messages });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ swapId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { swapId } = await context.params;
    const { text } = await parseJsonBody(request, sendMessageSchema);
    const db = await assertSwapParticipant(swapId, session.uid);

    const now = new Date().toISOString();
    const ref = db.collection("swaps").doc(swapId).collection("messages").doc();
    const record = {
      senderId: session.uid,
      senderName: session.displayName,
      text,
      createdAt: now,
    };

    await ref.set(record);
    return apiSuccess({ id: ref.id, ...record }, "Message sent.", 201);
  } catch (error) {
    return apiError(error);
  }
}
