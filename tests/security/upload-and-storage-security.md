# Upload & Storage Security Audit (`upload-and-storage-security.md`)

**Files Audited:** `src/app/api/uploads/item-image/route.ts`, `src/lib/integrations/cloudinary.ts`, `src/app/api/mystery-box/rounds/[roundId]/contribute/route.ts`, `src/components/mystery-box/ContributionFormClient.tsx`.

## Verified Defenses
| Check | Control Implemented | Automated Test Evidence |
|---|---|---|
| Allowed MIME types | Strictly `image/jpeg`, `image/png`, `image/webp`, `image/avif` | `cloudinary-upload-security.test.ts` (SVG & PDF rejected `400`) |
| Magic-byte validation | Validates JPEG (`FF D8 FF`), PNG (`89 50 4E 47`), WebP (`RIFF..WEBP`), AVIF (`ftypavif`/`ftypavis`) | `cloudinary-upload-security.test.ts` (disguised EXE, 0-byte, truncated PNG rejected `400`) |
| Size limit | Hard 5 MB (`5 * 1024 * 1024` bytes) server check | `cloudinary-upload-security.test.ts` (`>5 MB` rejected `400`) |
| Trusted Cloudinary URL | `isTrustedCloudinaryUrl` strictly requires `https://res.cloudinary.com/<CLOUDINARY_CLOUD_NAME>/image/upload/` | `mystery-box-comprehensive-qa.test.ts` (`https://evil.example/xss.png` rejected `400`) |
| Orphan cleanup | Failed contribution submissions & replaced rejected contributions trigger best-effort `deleteCloudinaryAsset` | Verified in `contribute/route.ts` |
| **Mystery Box UID Privacy (FIXED)** | `scope=mystery-box` routes uploads to opaque folder `antlers3/mystery-box` (zero UID); `contribute/route.ts` rejects any URL/publicId containing `session.uid` | `MB-PRIVACY-001` in `mystery-box-comprehensive-qa.test.ts` |
| Server-only secrets | `CLOUDINARY_API_SECRET` never imported in client code; confirmed absent in `.next/static/` | Client bundle secret scan (`ZERO_SECRETS_IN_CLIENT_BUNDLE`) |
