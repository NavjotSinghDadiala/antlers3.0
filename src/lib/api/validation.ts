import { ZodSchema } from "zod";
import { AppError } from "@/lib/api/response";

const MAX_JSON_BODY_BYTES = 256 * 1024; // 256 KB ceiling against oversized JSON DoS

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodSchema<T>
): Promise<T> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (!Number.isNaN(declaredLength) && declaredLength > MAX_JSON_BODY_BYTES) {
    throw new AppError(
      "Request payload exceeds the maximum allowed size.",
      413,
      "PAYLOAD_TOO_LARGE"
    );
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    throw new AppError("Invalid JSON request body.", 400, "INVALID_JSON");
  }

  if (Buffer.byteLength(text, "utf8") > MAX_JSON_BODY_BYTES) {
    throw new AppError(
      "Request payload exceeds the maximum allowed size.",
      413,
      "PAYLOAD_TOO_LARGE"
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new AppError("Invalid JSON request body.", 400, "INVALID_JSON");
  }

  return schema.parse(raw);
}
