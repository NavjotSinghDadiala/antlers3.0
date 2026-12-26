# Antlers 3.0 — Production Release & Recovery Runbook

This runbook documents backup, recovery, release readiness checklists, deployment verification, and rollback procedures for **Antlers 3.0** (`https://antlers-co.vercel.app/`).

---

## 1. Backup & Recovery Strategy

### 1.1 Firestore Database Backups
- **Recommended Production Configuration (Firebase / GCP Console, project `antlers-5f64f`):**
  1. Enable **Point-in-Time Recovery (PITR)** on the `(default)` Firestore database (allows recovery to any minute within the last 7 days).
  2. Configure a **daily scheduled Firestore backup** (retained 7–30 days) or scheduled export to a locked Google Cloud Storage bucket (`gcloud firestore export gs://<backup-bucket>`).
- **Recovery Procedure:**
  1. Never restore directly over live production without exporting current state first.
  2. Restore from a PITR timestamp or scheduled backup into a staging database or verified target via Firebase Console → Firestore → Backups → Restore.
  3. Validate collection counts (`users`, `items`, `borrows`, `swaps`, `swapEvents`, `notifications`) before switching traffic.

### 1.2 Environment Variable Recovery
- **Local:** `.env` (strictly Git-ignored; template tracked in `.env.example`).
- **Production:** Stored encrypted in **Vercel Project Settings → Environment Variables** (never stored in Git).
- **Rotation / Recovery:**
  - **Firebase Admin:** Rotate via Firebase Console → Project Settings → Service Accounts → Generate New Private Key; update `FIREBASE_ADMIN_PRIVATE_KEY` (preserving `\n` escapes) and revoke the compromised key.
  - **Cloudinary:** Rotate API Key/Secret in Cloudinary Dashboard → Settings → Access Keys; update `CLOUDINARY_API_KEY` & `CLOUDINARY_API_SECRET`.
  - **Upstash Redis:** Rotate REST token in Upstash Console → Database → REST API; update `UPSTASH_REDIS_REST_TOKEN`.
  - **Brevo:** Rotate API key in Brevo → SMTP & API → API Keys; update `BREVO_API_KEY`.

### 1.3 Cloudinary Asset Considerations
- Static editorial/brand assets live under `antlers3/static/*` (originals are also preserved in `public/assets/`).
- User listing photos live under `antlers3/items/<uid>/*` and are automatically cleaned up when removed via item edit or deletion.
- Enable **Cloudinary Auto-Backup** in Cloudinary Settings → Upload → Backup if long-term media recovery is required.

### 1.4 Safe Firestore Rules & Indexes Deployment
- Always review `git diff firestore.rules firestore.indexes.json` before deploying.
- Deploy rules/indexes independently of the Next.js app only after validation:
  ```powershell
  npx firebase-tools deploy --only firestore:rules,firestore:indexes --project antlers-5f64f
  ```
- Never deploy permissive `allow read, write: if true` rules.

---

## 2. Release Readiness Checklists

### 2.1 Environment & Vercel Configuration
- [ ] `NEXT_PUBLIC_APP_NAME="Antlers"`
- [ ] `NEXT_PUBLIC_APP_URL="https://antlers-co.vercel.app"` (never `http://localhost:3000`)
- [ ] All 6 `NEXT_PUBLIC_FIREBASE_*` variables match Firebase project `antlers-5f64f`.
- [ ] All 3 `FIREBASE_ADMIN_*` variables belong to the same `antlers-5f64f` project.
- [ ] `SESSION_COOKIE_NAME="antlers_session"` and `SESSION_COOKIE_MAX_AGE_DAYS="5"`.
- [ ] `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` set (server-only).
- [ ] `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` set (server-only).
- [ ] `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME` set (server-only).

### 2.2 Firebase & Domain Configuration
- [ ] Firebase Authentication → Sign-in method → **Google** enabled.
- [ ] Firebase Authentication → Settings → Authorized Domains includes `antlers-co.vercel.app` (and any custom production domain).
- [ ] `firestore.rules` and `firestore.indexes.json` deployed to `antlers-5f64f`.
- [ ] Brevo sender (`antlers.sharing@gmail.com` or custom verified domain) verified in Brevo dashboard.

### 2.3 Security Verification
- [ ] Admin allowlist in `src/lib/auth/admin-allowlist.server.ts` restricted strictly to `dadialanavjotsingh@gmail.com` and `antlers.sharing@gmail.com`.
- [ ] `npm test` (Vitest RBAC, ownership, state-transition, reliability suite), `npm run typecheck`, `npm run lint`, and `npm run build` all pass with exit code `0`.
- [ ] No `.env` or service-account JSON tracked in Git.

---

## 3. Deployment & Rollback Procedures

### 3.1 Deployment Procedure
1. Verify local `main`, `origin/main`, and `antlers/main` point to the exact same verified commit SHA.
2. Trigger Vercel deployment from the verified `main` commit (or via Vercel Dashboard).
3. Run the **Post-Deployment Smoke Tests** below immediately after deployment.

### 3.2 Post-Deployment Smoke Tests
1. `GET https://antlers-co.vercel.app/api/health` → confirm `status: "ok"` and all 4 services (`firebaseAdmin`, `cloudinary`, `brevo`, `upstashRedis`) report `true`.
2. `GET https://antlers-co.vercel.app/` → confirm HTTP `200`, `<meta name="description">` and `<link rel="canonical" href="https://antlers-co.vercel.app">` inside `<head>`, and `Content-Security-Policy` + `Cross-Origin-Opener-Policy` headers present.
3. `GET https://antlers-co.vercel.app/robots.txt` & `/sitemap.xml` → confirm production URL (no `localhost`).
4. Sign in with an ordinary Google account → confirm `/dashboard` loads and `/admin` redirects away.
5. Sign in with an allowlisted Admin Google account → confirm User/Admin switcher works and `/admin` loads real Firestore data.

### 3.3 Instant Rollback Procedure
- **Application Rollback (Vercel):** Vercel Dashboard → Project → **Deployments** → select the last known healthy deployment → **Promote to Production** (instant zero-rebuild rollback).
- **Firestore Rules Rollback:** Firebase Console → Firestore Database → **Rules** → **Version History** → select previous release → **Restore**, or `git checkout <last-good-sha> -- firestore.rules` and redeploy rules.
