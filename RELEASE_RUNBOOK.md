# Antlers 3.0 — Free-Tier Release, Security & Zero-Cost Recovery Runbook

This runbook documents **zero-cost / free-tier** operational limits, dependency security posture, manual backup & recovery procedures, and monitoring thresholds for **Antlers 3.0** (`https://antlers-co.vercel.app/`).

---

## 1. Free-Tier Service Inventory & Quotas

> **Note:** Account-specific plan tiers and live consumption cannot be queried from `.env` alone and must be inspected directly in each provider's dashboard below.

| Service | Configured In `.env` | Published Free-Tier Reference Limits | Dashboard Inspection URL |
|---|---|---|---|
| **Firebase Auth** | `antlers-5f64f` (Google Sign-In) | Spark Free: 50,000 MAU (Google provider) | `https://console.firebase.google.com/project/antlers-5f64f/authentication/users` |
| **Cloud Firestore** | `antlers-5f64f` (`asia-south1`) | Spark Free: 1 GiB storage, 50K reads/day, 20K writes/day, 20K deletes/day | `https://console.firebase.google.com/project/antlers-5f64f/firestore/usage` |
| **Vercel** | `antlers-co.vercel.app` | Hobby Free: 100 GB bandwidth/mo, 1M edge requests, 100K fluid/serverless invocations | `https://vercel.com/dashboard` → Usage |
| **Cloudinary** | Cloud `dozs9nea8` | Free Plan: 25 monthly credits (storage + bandwidth + transformations) | `https://console.cloudinary.com/console/usage` |
| **Upstash Redis** | REST URL + Token | Free Tier: 500K commands/mo, 256 MB storage | `https://console.upstash.com/` |
| **Brevo** | `antlers.sharing@gmail.com` | Free Plan: 300 transactional emails/day | `https://app.brevo.com/` → Transactional → Statistics |
| **GitHub** | `origin` + `antlers` dual remotes | Free: Unlimited public/private repos & dual-remote sync | `https://github.com/antlers2027/antlers` |

### Built-In Zero-Cost Quota Protections
- **Session Read Deduplication:** `getServerSession()` is wrapped in `React.cache()`, cutting per-navigation Firestore `users` reads and session verifications by 50%.
- **Public Redis Caching (300s TTL + Instant Mutation Invalidation):** Approved listings (`antlers3:public:items`) and public swap events (`antlers3:public:swap-events`) are cached for 5 minutes in fail-open Upstash Redis and reused across `/home`, `/swap-events`, and `/dashboard`.
- **Bounded Queries:** Every Firestore collection query uses explicit `.limit(...)` (never unbounded collection scans).
- **Direct Cloudinary Delivery:** Custom Next.js image loader serves `f_auto,q_auto:eco,w_<width>,c_limit` straight from Cloudinary CDN, avoiding Vercel `/_next/image` quota usage and double compression.
- **Brevo Deduplication & Fail-Open:** Deterministic SHA-256 `userId:eventKey` notification IDs prevent duplicate emails on retries; 10s `AbortSignal.timeout` + `try/catch` ensures email failures never break core transactions.

---

## 2. Dependency Security Posture

- **Resolved via safe non-breaking overrides (`package.json`):**
  - `@grpc/grpc-js` pinned to `^1.14.7` (eliminates 4 HIGH advisories across `firebase` / `@firebase/firestore`).
  - `postcss` pinned to `^8.5.35` (eliminates HIGH `postcss` and MODERATE `next` advisories without breaking Next.js 15.5).
- **Remaining Known Advisories (Deferred Major Upgrades — Verified Low Practical Risk):**
  1. **`zod` (1 High, `<4.6.6`):** Requires breaking major upgrade `3.x → 4.x`. Mitigated by strict small collection caps (`images.max(4)`) and rate limiting.
  2. **`uuid` (8 Moderate transitive entries under `firebase-admin@13.10.0`):** `uuid@9.0.1` is required by CommonJS `google-gax`/`gaxios`/`teeny-request` (forcing ESM-only `uuid@11+` breaks `firebase-admin@13`). Only affects `uuid.v3/v5/v6` with caller-supplied `buf` (unused in Antlers).

---

## 3. Zero-Cost Backup & Recovery (Firebase Spark Compatible)

> **Important:** Automated Firestore PITR and `gcloud firestore export` to GCS require the paid **Blaze** plan. The procedures below work at **\$0 cost** on Firebase Spark.

### 3.1 Free Manual Firestore JSON Backup
Run locally whenever taking a periodic snapshot (reads top-level collections via Admin SDK into Git-ignored `backups/<timestamp>/`):
```powershell
node scripts/backup-firestore-free.mjs
```
- Backed up collections: `users`, `items`, `borrows`, `swaps`, `swapEvents`, `notifications`.
- Store encrypted copies of `backups/` offline (e.g. encrypted local drive or private cloud archive). **Never commit `backups/` to Git.**

### 3.2 Free Manual Import / Recovery Procedure
1. Export a fresh snapshot of current state first (`node scripts/backup-firestore-free.mjs`).
2. Test restoration against a local Firebase Emulator or staging project before touching production.
3. Restore only the specific affected documents/collections using a targeted Admin SDK `batch.set(ref, doc, { merge: true })` script so unaffected live data is preserved.

### 3.3 Firestore Rules, Indexes & Source Recovery
- **Source Code:** Permanently mirrored across both `origin` (`NavjotSinghDadiala/antlers3.0`) and `antlers` (`antlers2027/antlers`) on `main`.
- **Firestore Rules Console Rollback:** Firebase Console → Firestore → **Rules** → **Version History** → **Restore**.
- **Git Rules & Indexes Rollback:**
  ```powershell
  git checkout <last-good-sha> -- firestore.rules firestore.indexes.json
  npx firebase-tools deploy --only firestore:rules,firestore:indexes --project antlers-5f64f
  ```

### 3.4 Environment Variables & Credential Rotation
- Store a secure offline copy of `.env` in a password manager (never in Git).
- Production variables live encrypted in **Vercel Project Settings → Environment Variables**.
- Rotate compromised keys in Firebase Service Accounts, Cloudinary Access Keys, Upstash REST API, or Brevo API Keys, update Vercel + `.env`, redeploy, and revoke the old key.

### 3.5 Cloudinary & Vercel Rollback
- **Cloudinary:** Static assets (`antlers3/static/*`) are backed up in `public/assets/`. User listing photos (`antlers3/items/<uid>/*`) are automatically deleted when removed via item edit/delete to keep free credits clean.
- **Vercel Instant Rollback:** Vercel Dashboard → **Deployments** → select previous healthy deployment → **⋯ → Promote to Production**.

---

## 4. Free-Tier Monitoring Checklist

Check weekly (or after launch spikes) and act at **70% warning / 85% urgent** thresholds:

- [ ] **Firestore Reads / Writes / Storage:** Warning at 35K reads/day, 14K writes/day, or 700 MB storage.
- [ ] **Vercel Bandwidth & Invocations:** Warning at 70 GB/mo bandwidth or 70K function invocations.
- [ ] **Cloudinary Credits:** Warning at 17.5 / 25 monthly credits (70%).
- [ ] **Upstash Redis:** Warning at 350K / 500K monthly commands or 180 MB storage.
- [ ] **Brevo Emails:** Warning at 210 / 300 daily transactional emails.

---

## 5. Production Release & Smoke-Test Checklist

- [ ] `NEXT_PUBLIC_APP_URL="https://antlers-co.vercel.app"` set in Vercel Environment Variables.
- [ ] Firebase Auth Authorized Domains includes `antlers-co.vercel.app`.
- [ ] `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` all pass (`0`).
- [ ] `origin/main` and `antlers/main` point to the exact same commit SHA.
- [ ] Post-deploy: `GET /api/health` returns all 4 services `true`; `/` has `<meta name="description">` & `<link rel="canonical">` in `<head>`; Google Sign-In & Admin allowlist verified.
