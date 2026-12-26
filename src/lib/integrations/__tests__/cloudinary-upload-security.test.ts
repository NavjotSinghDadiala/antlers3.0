import { describe, expect, it } from "vitest";
import { uploadImageBuffer } from "@/lib/integrations/cloudinary";

describe("MB-UPLOAD-001..006: Cloudinary Upload Security & File Signature Validation", () => {
  it("rejects SVG upload (XSS vector)", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    await expect(
      uploadImageBuffer({ buffer: svg, mimeType: "image/svg+xml" })
    ).rejects.toThrow(/unsupported image type/i);
  });

  it("rejects PDF upload", async () => {
    const pdf = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj");
    await expect(
      uploadImageBuffer({ buffer: pdf, mimeType: "application/pdf" })
    ).rejects.toThrow(/unsupported image type/i);
  });

  it("rejects Windows EXE disguised with image/jpeg MIME type (magic-byte check)", async () => {
    const fakeExe = Buffer.from("MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00\xff\xff");
    await expect(
      uploadImageBuffer({ buffer: fakeExe, mimeType: "image/jpeg" })
    ).rejects.toThrow(/valid image signature/i);
  });

  it("rejects zero-byte file", async () => {
    await expect(
      uploadImageBuffer({ buffer: Buffer.alloc(0), mimeType: "image/png" })
    ).rejects.toThrow(/valid image signature/i);
  });

  it("rejects corrupted / truncated file under 12 bytes", async () => {
    const tiny = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
    await expect(
      uploadImageBuffer({ buffer: tiny, mimeType: "image/png" })
    ).rejects.toThrow(/valid image signature/i);
  });

  it("rejects oversized file exceeding 5 MB", async () => {
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 16);
    // Add valid JPEG header so size check specifically catches it
    oversized[0] = 0xff;
    oversized[1] = 0xd8;
    oversized[2] = 0xff;
    await expect(
      uploadImageBuffer({ buffer: oversized, mimeType: "image/jpeg" })
    ).rejects.toThrow(/maximum allowed size of 5 MB/i);
  });
});
