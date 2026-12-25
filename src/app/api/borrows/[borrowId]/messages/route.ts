import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";

const sendMessageSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(1000, "Message is too long."),
});

async function assertParticipant(borrowId: string, uid: string) {
  const db = getAdminDb();
  const snap = await db.collection("borrows").doc(borrowId).get();
  if (!snap.exists) {
    throw new AppError("Conversation not found.", 404, "BORROW_NOT_FOUND");
  }
  const data = snap.data() ?? {};
  if (data.borrowerId !== uid && data.lenderId !== uid) {
    throw new AppError(
      "Only the borrower and item owner can access this conversation.",
      403,
      "CONVERSATION_FORBIDDEN"
    );
  }
  return { db, borrow: data };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ borrowId: string }> }
) {
  try {
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { borrowId } = await context.params;
    const { db } = await assertParticipant(borrowId, session.uid);

    const msgSnap = await db
      .collection("borrows")
      .doc(borrowId)
      .collection("messages")
      .orderBy("createdAt", "asc")
      .limit(100)
      .get();

    const messages = msgSnap.docs.map((doc) => {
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
  context: { params: Promise<{ borrowId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { borrowId } = await context.params;
    const { text } = await parseJsonBody(request, sendMessageSchema);
    const { db } = await assertParticipant(borrowId, session.uid);

    const now = new Date().toISOString();
    const msgRef = db
      .collection("borrows")
      .doc(borrowId)
      .collection("messages")
      .doc();

    // Sender identity is ALWAYS derived from the verified server session
    const messageRecord = {
      senderId: session.uid,
      senderName: session.displayName,
      text,
      createdAt: now,
    };

    await msgRef.set(messageRecord);

    return apiSuccess({ id: msgRef.id, ...messageRecord }, "Message sent.", 201);
  } catch (error) {
    return apiError(error);
  }
}
