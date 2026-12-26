import { assertSameOrigin } from "@/lib/api/origin";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/rbac";
import { uploadImageBuffer } from "@/lib/integrations/cloudinary";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    await enforceRateLimit({
      scope: "item-upload",
      identifier: session.uid,
      limit: 20,
      windowSeconds: 300,
    });

    const formData = await request.formData();
    const file = formData.get("file");
    const scope = formData.get("scope");

    if (!(file instanceof File)) {
      throw new AppError("An image file is required.", 400, "MISSING_FILE");
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Mystery Box uploads use an anonymous opaque folder so the contributor's
    // Firebase UID is never embedded in the public Cloudinary URL shown on Reveal.
    const folder =
      scope === "mystery-box"
        ? "antlers3/mystery-box"
        : `antlers3/items/${session.uid}`;

    const uploaded = await uploadImageBuffer({
      buffer,
      mimeType: file.type,
      folder,
    });

    return apiSuccess(uploaded, "Image uploaded.", 201);
  } catch (error) {
    return apiError(error);
  }
}
