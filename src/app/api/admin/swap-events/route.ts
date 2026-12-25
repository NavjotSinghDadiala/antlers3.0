import { z } from "zod";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";

const createSwapEventSchema = z.object({
  name: z.string().trim().min(3, "Event name must be at least 3 characters.").max(120),
  description: z.string().trim().min(10, "Provide a brief description.").max(600),
  status: z.enum(["PENDING", "REGISTRATION_OPEN"]).default("REGISTRATION_OPEN"),
  isWeekly: z.boolean().default(true),
  scheduledDay: z.string().trim().max(40).optional(),
  maxParticipants: z.number().int().min(2).max(500).default(50),
});

function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return;
  try {
    if (new URL(origin).host !== host) {
      throw new AppError("Cross-origin request rejected.", 403, "CSRF_ORIGIN_MISMATCH");
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError("Invalid request origin.", 403, "INVALID_ORIGIN");
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const input = await parseJsonBody(request, createSwapEventSchema);

    const db = getAdminDb();
    const now = new Date().toISOString();
    const docRef = db.collection("swapEvents").doc();

    const eventRecord = {
      name: input.name,
      description: input.description,
      status: input.status,
      isWeekly: input.isWeekly,
      ...(input.scheduledDay ? { scheduledDay: input.scheduledDay } : {}),
      maxParticipants: input.maxParticipants,
      approvedParticipantCount: 0,
      createdBy: admin.uid,
      createdAt: now,
      updatedAt: now,
    };

    await docRef.set(eventRecord);

    return apiSuccess(
      { id: docRef.id, ...eventRecord },
      "Swap event created.",
      201
    );
  } catch (error) {
    return apiError(error);
  }
}
