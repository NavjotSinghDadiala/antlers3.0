import { afterEach, describe, expect, it } from "vitest";
import {
  isTrustedCloudinaryUrl,
  uploadImageBuffer,
} from "@/lib/integrations/cloudinary";

describe("Stage 14 Cloudinary upload validation & security negative cases", () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("rejects unsupported MIME types (e.g. SVG / HTML / PDF)", async () => {
    await expect(
      uploadImageBuffer({
        buffer: Buffer.from("<svg><script>alert(1)</script></svg>"),
        mimeType: "image/svg+xml",
      })
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_FILE_TYPE" });

    await expect(
      uploadImageBuffer({
        buffer: Buffer.from("%PDF-1.4"),
        mimeType: "application/pdf",
      })
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_FILE_TYPE" });
  });

  it("rejects files exceeding the 5 MB limit", async () => {
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 1, 0xff);
    await expect(
      uploadImageBuffer({
        buffer: oversized,
        mimeType: "image/jpeg",
      })
    ).rejects.toMatchObject({ statusCode: 400, code: "FILE_TOO_LARGE" });
  });

  it("rejects empty or spoofed files whose magic bytes do not match an image", async () => {
    await expect(
      uploadImageBuffer({
        buffer: Buffer.alloc(0),
        mimeType: "image/png",
      })
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_FILE_SIGNATURE" });

    await expect(
      uploadImageBuffer({
        buffer: Buffer.from("<html><body>not really a jpeg file</body></html>"),
        mimeType: "image/jpeg",
      })
    ).rejects.toMatchObject({ statusCode: 400, code: "INVALID_FILE_SIGNATURE" });
  });

  it("strictly validates trusted Cloudinary URLs for the configured cloud name", () => {
    process.env.CLOUDINARY_CLOUD_NAME = "dozs9nea8";
    expect(
      isTrustedCloudinaryUrl(
        "https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/items/a.jpg"
      )
    ).toBe(true);
    expect(
      isTrustedCloudinaryUrl("https://evil.example.com/fake.jpg")
    ).toBe(false);
    expect(
      isTrustedCloudinaryUrl(
        "https://res.cloudinary.com/other-cloud/image/upload/v1/a.jpg"
      )
    ).toBe(false);
    expect(isTrustedCloudinaryUrl("javascript:alert(1)")).toBe(false);
  });
});
