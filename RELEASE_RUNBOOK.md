# Antlers 3.0 — Production Release, Security & Disaster Recovery Runbook

This runbook documents dependency security posture, Firestore disaster recovery for **`antlers-5f64f` (`asia-south1`)**, credential rotation, release checklists, and rollback procedures for **Antlers 3.0** (`https://antlers-co.vercel.app/`).

---

## 1. Dependency Security Posture

- **Resolved via safe non-breaking overrides (`package.json`):**
  - `@grpc/grpc-js` pinned to `^1.14.7` (eliminates 4 HIGH advisories across `firebase` / `@firebase/firestore`).
  - `postcss` pinned to `^8.5.35` (eliminates HIGH `postcss` and MODERATE `next` advisories without breaking Next.js 15.5).
- **Remaining Known Advisories (Deferred Major Upgrades — Verified Low Practical Risk):**
  1. **`zod` (1 High, `<4.6.6`):** Requires breaking major upgrade `3.x → 4.x`. Mitigated in Antlers 3.0 because all collection schemas enforce small upper bounds (e.g., `images.max(4)`) and mutation routes are rate-limited. Plan a dedicated `zod@4` migration PR when ready.
  2. **`uuid` (8 Moderate transitive entries under `firebase-admin@13.10.0`):** `uuid@9.0.1` is used by CommonJS `google-gax`/`gaxios`/`teeny-request` (forcing ESM-only `uuid@11+` breaks `firebase-admin@13`). Advisory only affects `uuid.v3/v5/v6` with caller-supplied `buf`, which Antlers does not invoke. Resolved when upgrading to `firebase-admin@14.x`.
- **Rule:** Never run `npm audit fix --force` without testing Next.js 15.5, React 19, and Firebase Admin compatibility.

---

## 2. Firestore Disaster Recovery (`antlers-5f64f` · `asia-south1`)

> **Important:** Enabling Point-in-Time Recovery (PITR) or Scheduled Backups requires the Firebase **Blaze (pay-as-you-go)** billing plan. Do **not** enable paid backup features without explicit project-owner approval.

### 2.1 Point-in-Time Recovery (PITR)
- **What it provides:** Continuous recovery to any minute within the last **7 days** (protects against accidental bulk deletes or bad writes).
- **How to enable (Console):**
  1. Open [Google Cloud Console → Firestore → Databases](https://console.cloud.google.com/firestore/databases?project=antlers-5f64f).
  2. Select `(default)` (`asia-south1`) → **Disaster recovery** → **Edit** → Enable **Point-in-time recovery**.
- **CLI Equivalent (only after approval):**
  ```powershell
  gcloud firestore databases update --project=antlers-5f64f --database="(default)" --enable-pitr
  ```
- **Estimated Cost (`asia-south1` / Mumbai):**
  - Charged at standard Firestore storage rate for retained historical data (~**\$0.18–\$0.22 / GiB-month** in `asia-south1`). For an early-stage database (< 1 GiB), PITR typically costs **< \$0.25/month**.

### 2.2 Scheduled Backups
- **Recommended Retention Policy:**
  - **Daily backups:** Retain **7 days** (fast recovery from recent incidents).
  - **Weekly backups:** Retain **4–8 weeks** (longer-term recovery for unnoticed data corruption).
- **How to configure (Console):**
  1. Google Cloud Console → Firestore → **Backups** → **Create schedule** (project `antlers-5f64f`, database `(default)`, region `asia-south1`).
  2. Create a **Daily** schedule with `7d` retention (and optionally a **Weekly** schedule with `4w` retention).
- **CLI Equivalent (only after approval):**
  ```powershell
  gcloud firestore backups schedules create --project=antlers-5f64f --database="(default)" --recurrence=daily --retention=7d
  ```
- **Estimated Cost (`asia-south1`):**
  - Backup storage: ~**\$0.026–\$0.03 / GiB-month** (for < 1 GiB database, **< \$0.05/month**).
  - Restore operation: ~**\$0.03 / GiB** restored (one-time per restore).

### 2.3 Required IAM Permissions
Grant least-privilege roles to the operator or CI service account managing backups/recovery:
- **Configure schedules & view backups:** `roles/datastore.backupsAdmin`
- **Restore backup into a new database:** `roles/datastore.owner` (or `roles/datastore.restoreAdmin`)
- **Manual GCS export/import (optional):** `roles/datastore.importExportAdmin` + `roles/storage.objectAdmin` on the export bucket.

---

## 3. Recovery Validation Procedures

### 3.1 Firestore Backup Restoration (Safe Non-Destructive Flow)
1. **Never overwrite `(default)` blindly.** First restore the backup into a new staging database (e.g., `antlers-restore-check`) via Console → Firestore → Backups → **Restore**.
2. Inspect restored document counts for `users`, `items`, `borrows`, `swaps`, `swapEvents`, and `notifications`.
3. Only after verifying integrity, export/migrate affected documents or switch the application database target.

### 3.2 Firestore Rules & Indexes Recovery
- Both `firestore.rules` and `firestore.indexes.json` are version-controlled in Git across both `origin` and `antlers`.
- **Fast Console Rollback (Rules):** Firebase Console → Firestore → **Rules** → **Version History** → select previous release → **Restore**.
- **Git Rollback (Rules & Indexes):**
  ```powershell
  git checkout <last-good-sha> -- firestore.rules firestore.indexes.json
  npx firebase-tools deploy --only firestore:rules,firestore:indexes --project antlers-5f64f
  ```

### 3.3 Firebase Admin Credential & Environment Variable Recovery
- **Local:** `.env` (strictly Git-ignored; variable template in `.env.example`).
- **Production:** Encrypted in **Vercel Project Settings → Environment Variables**.
- **Rotation Procedure:**
  1. **Firebase Admin:** Firebase Console → Project Settings → Service Accounts → **Generate New Private Key** → update `FIREBASE_ADMIN_PRIVATE_KEY` (preserving `\n` escapes) in Vercel + `.env` → redeploy → delete old key in GCP IAM.
  2. **Cloudinary:** Cloudinary Dashboard → Settings → Access Keys → generate/rotate key → update `CLOUDINARY_API_KEY` & `CLOUDINARY_API_SECRET`.
  3. **Upstash Redis:** Upstash Console → Database → REST API → reset token → update `UPSTASH_REDIS_REST_TOKEN`.
  4. **Brevo:** Brevo → SMTP & API → API Keys → create new key → update `BREVO_API_KEY` → revoke old key.

### 3.4 Cloudinary Asset Recovery
- Static brand & editorial photography under `antlers3/static/*` has full local backups in `public/assets/`.
- User-uploaded listing photos live under `antlers3/items/<uid>/*`. Optional **Cloudinary Auto-Backup** can be enabled in Cloudinary Settings → Upload → Backup for recoverable deletion history.

### 3.5 Vercel Deployment Rollback
1. Open Vercel Dashboard → Project (`antlers-co`) → **Deployments**.
2. Locate the last known healthy production deployment.
3. Click **⋯ → Promote to Production** (instant rollback without rebuilding).

---

## 4. Production Release Checklist

### 4.1 Environment & Services
- [ ] `NEXT_PUBLIC_APP_NAME="Antlers"` and `NEXT_PUBLIC_APP_URL="https://antlers-co.vercel.app"`.
- [ ] All 6 `NEXT_PUBLIC_FIREBASE_*` and 3 `FIREBASE_ADMIN_*` variables point to `antlers-5f64f`.
- [ ] `SESSION_COOKIE_NAME="antlers_session"` and `SESSION_COOKIE_MAX_AGE_DAYS="5"`.
- [ ] `CLOUDINARY_*`, `UPSTASH_REDIS_REST_*`, and `BREVO_*` configured as server-only secrets in Vercel.
- [ ] Firebase Auth Authorized Domains includes `antlers-co.vercel.app` (and any custom domain).
- [ ] `firestore.rules` and `firestore.indexes.json` deployed to `antlers-5f64f`.
- [ ] Brevo sender verified (`antlers.sharing@gmail.com` or verified custom domain).

### 4.2 Pre-Deploy Verification
- [ ] `npm test` (29+ Vitest tests pass), `npm run typecheck`, `npm run lint`, `npm run build` all exit `0`.
- [ ] `origin/main` and `antlers/main` point to the exact same commit SHA.
- [ ] `.env` and service-account JSONs are untracked and Git-ignored.

### 4.3 Post-Deployment Smoke Tests
1. `GET https://antlers-co.vercel.app/api/health` → `status: "ok"` and all 4 services `true`.
2. `GET https://antlers-co.vercel.app/` → HTTP `200`, `<meta name="description">` & `<link rel="canonical">` inside `<head>`, CSP & COOP headers present.
3. `GET https://antlers-co.vercel.app/robots.txt` & `/sitemap.xml` → production URLs (no `localhost`).
4. Sign in with an ordinary Google account → `/dashboard` works, `/admin` redirects away.
5. Sign in with an allowlisted Admin account (`dadialanavjotsingh@gmail.com` or `antlers.sharing@gmail.com`) → User/Admin switcher and `/admin` work.
