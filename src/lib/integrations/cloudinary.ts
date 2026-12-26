import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import { AppError } from "@/lib/api/response";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      "Image upload service is not configured.",
      503,
      "MEDIA_SERVICE_UNAVAILABLE"
    );
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

function hasValidImageMagicBytes(buffer: Buffer): boolean {
  if (buffer.byteLength < 12) return false;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return true;
  }
  // AVIF: ....ftypavif or ....ftypavis
  const ftyp = buffer.subarray(4, 12).toString("ascii");
  if (ftyp === "ftypavif" || ftyp === "ftypavis") {
    return true;
  }

  return false;
}

export async function uploadImageBuffer(params: {
  buffer: Buffer;
  mimeType: string;
  folder?: string;
}): Promise<{ secureUrl: string; publicId: string }> {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(params.mimeType)) {
    throw new AppError(
      "Unsupported image type. Allowed formats: JPEG, PNG, WebP, AVIF.",
      400,
      "INVALID_FILE_TYPE"
    );
  }

  if (params.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new AppError(
      "Image exceeds the maximum allowed size of 5 MB.",
      400,
      "FILE_TOO_LARGE"
    );
  }

  if (!hasValidImageMagicBytes(params.buffer)) {
    throw new AppError(
      "File content does not match a valid image signature.",
      400,
      "INVALID_FILE_SIGNATURE"
    );
  }

  configureCloudinary();

  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: params.folder ?? "antlers3/items",
        resource_type: "image",
      },
      (error, response) => {
        if (error || !response) {
          reject(error ?? new Error("Cloudinary upload failed"));
          return;
        }
        resolve(response);
      }
    );

    stream.end(params.buffer);
  });

  return {
    secureUrl: result.secure_url,
    publicId: result.public_id,
  };
}

export function isTrustedCloudinaryUrl(url: string): boolean {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName || !url) return false;
  return url.startsWith(`https://res.cloudinary.com/${cloudName}/image/upload/`);
}

export function isSafeCloudinaryPublicId(publicId: string): boolean {
  if (!publicId || publicId.includes("..") || publicId.length > 240) {
    return false;
  }
  return /^antlers3\/[a-zA-Z0-9/_-]+$/.test(publicId);
}

export async function deleteCloudinaryAsset(publicId: string): Promise<void> {
  if (!isSafeCloudinaryPublicId(publicId) || !isCloudinaryConfigured()) return;
  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });
  } catch {
    // Best-effort cleanup so primary DB flows never crash on orphan deletion
  }
}
