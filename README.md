# Antlers 3.0

**Antlers** is a community resource-sharing platform built around **lending**, **borrowing**, **donating**, and **swapping** everyday items.

> *Where Everything Begins.*

## Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion
- **Backend:** Next.js Server-Side Route Handlers + Firebase Admin SDK
- **Authentication:** Firebase Authentication with **Google Sign-In only** (HTTP-only server-verified session cookies, zero passwords or legacy registration)
- **Database:** Firebase Firestore (strict server-write-only Security Rules, participant-scoped real-time `onSnapshot` listeners, transactional state machines)
- **Media:** Cloudinary (server-side signed uploads with MIME + magic-byte validation and 5 MB limit)
- **Email:** Brevo (server-side transactional milestone emails)
- **Caching & Rate Limiting:** Upstash Redis (fail-open public catalog caching and anonymous rate limiting; never used for auth, sessions, or RBAC)

## Architecture & Key Features

- **Public Experience:** Cinematic landing page (`/`) with scroll-driven double-door transition, item discovery (`/home`), listing detail (`/items/[id]`), `/what-we-offer`, `/how-it-works`, `/swap-events`, `/community`, `/games`, and `/blog`.
- **Authenticated Member Workspace (`/dashboard`):** Listings & donations management, item creation (`/items/new`) & editing (`/items/[id]/edit`), borrowing lifecycle (`/borrows/[borrowId]`), item-to-item swap marketplace (`/swaps/[swapId]`), real-time Firestore chat threads, swap event registration, and interactive Notification Centre.
- **Administration Console (`/admin`):** Strictly allowlisted two-email server-verified Admin access (`src/lib/auth/admin-allowlist.server.ts`) with User/Admin mode switching, listing moderation, member status controls, and swap event lifecycle management.
- **Security Posture:** HTTP-only session cookies verified on every request, CSRF Origin/Referer checks, fail-open Upstash rate limiting on high-abuse routes, server-only writes in `firestore.rules`, and `noindex` protection on all private routes.

## Local Setup

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Copy `.env.example` to `.env` (single local environment file; never commit `.env`):
   ```powershell
   Copy-Item .env.example .env
   ```
3. Populate the required credentials in `.env`:
   - **Firebase Client & Admin SDK:** `NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_ADMIN_*`, `SESSION_COOKIE_*` (with Google Sign-In enabled and Firestore created).
   - **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
   - **Upstash Redis:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
   - **Brevo:** `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`.
4. Deploy Firestore rules and indexes to your Firebase project:
   ```powershell
   npx firebase-tools deploy --only firestore:rules,firestore:indexes --project antlers-5f64f
   ```
5. Start the local development server:
   ```powershell
   npm run dev
   ```
6. Verify health and integrations at `GET /api/health`.

## Verification Commands

```powershell
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm test            # Vitest security & state-transition suite
npm run build       # Production Next.js build
```

## Documentation

- [Architecture Overview](./docs/architecture/OVERVIEW.md)
- [Folder Structure](./docs/architecture/FOLDER_STRUCTURE.md)
- [Firestore Schema](./docs/database/FIRESTORE_SCHEMA.md)
- [Authentication & RBAC](./docs/security/AUTH_AND_RBAC.md)
- [Scalability Plan](./docs/scalability/SCALABILITY_PLAN.md)
- [Historical User Migration Strategy](./docs/migration/HISTORICAL_USERS_MIGRATION.md)
