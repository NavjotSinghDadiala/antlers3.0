import { ZodSchema } from "zod";
import { AppError } from "@/lib/api/response";

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodSchema<T>
): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new AppError("Invalid JSON request body.", 400, "INVALID_JSON");
  }

  return schema.parse(raw);
}
