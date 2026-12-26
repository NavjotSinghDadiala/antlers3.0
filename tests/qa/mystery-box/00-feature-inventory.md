# Mystery Box — Complete Feature & Architecture Inventory

**Project:** Antlers 3.0 (`D:\antler\antlers3.0`)  
**Baseline Commit Audited:** `219ab5c`  
**Audit Date:** 2026-12-26

---

## 1. Routes Inventory (7 UI Pages + 11 API Route Handlers + 1 Shared Upload Route)

### Public & Participant UI Pages
| Route | File | Auth Requirement | Purpose |
|---|---|---|---|
| `/games` | `src/app/games/page.tsx` | Public | Games Center with Featured **Mystery Box** spotlight card + active round shortcut + original Antlers 2.0 games. |
| `/games/mystery-box` | `src/app/games/mystery-box/page.tsx` | Public | Immersive Midnight Velvet Mystery Box landing page (hero, 6-step journey, pillars, real Firestore active/past rounds or empty state, FAQ accordion, CTA). |
| `/games/mystery-box/[roundId]` | `src/app/games/mystery-box/[roundId]/page.tsx` | Public (Drafts hidden -> 404) | Round details, schedule, venue, rules, participant/gift counts, join/withdraw & next-step CTAs. |
| `/games/mystery-box/[roundId]/contribute` | `src/app/games/mystery-box/[roundId]/contribute/page.tsx` | Authenticated + Registered | 1-item-per-round contribution form with multi-photo Cloudinary upload & rejected-item replacement. |
| `/games/mystery-box/[roundId]/my-box` | `src/app/games/mystery-box/[roundId]/my-box/page.tsx` | Authenticated | 4-stage personal participation timeline, meetup details strip, and contextual next-action CTA. |
| `/games/mystery-box/[roundId]/reveal` | `src/app/games/mystery-box/[roundId]/reveal/page.tsx` | Authenticated + Allocated Recipient | Animated interactive lid-lift gift unboxing, anonymous pickup code, physical receipt confirmation, and post-receipt secret contributor reveal. |
| `/admin/mystery-box` | `src/app/(dashboard)/admin/mystery-box/page.tsx` | Allowlisted Admin (`dadialanavjotsingh@gmail.com` / `antlers.sharing@gmail.com`) | Full Admin Operations Console: Create Round, Lifecycle controls, Moderation, Eligibility & Locked CSPRNG Allocation, Mobile Meetup Desk, Audit Log. |

### Participant API Routes (`Cache-Control: no-store, private`)
| Method & Endpoint | File | Auth / Guards | Firestore Collections Touched |
|---|---|---|---|
| `POST /api/mystery-box/rounds/[roundId]/join` | `src/app/api/mystery-box/rounds/[roundId]/join/route.ts` | Same-Origin, Verified Auth, Rate Limit (15/10m) | `mysteryBoxRounds`, `mysteryBoxParticipants`, `mysteryBoxContributions`, `notifications` |
| `POST /api/mystery-box/rounds/[roundId]/withdraw` | `src/app/api/mystery-box/rounds/[roundId]/withdraw/route.ts` | Same-Origin, Verified Auth | `mysteryBoxRounds`, `mysteryBoxParticipants`, `mysteryBoxContributions` |
| `POST /api/mystery-box/rounds/[roundId]/contribute` | `src/app/api/mystery-box/rounds/[roundId]/contribute/route.ts` | Same-Origin, Verified Auth, Rate Limit (15/10m), Trusted Cloudinary URL | `mysteryBoxRounds`, `mysteryBoxParticipants`, `mysteryBoxContributions`, `notifications` |
| `GET /api/mystery-box/rounds/[roundId]/reveal` | `src/app/api/mystery-box/rounds/[roundId]/reveal/route.ts` | Verified Auth, Recipient-Only | `mysteryBoxRounds`, `mysteryBoxParticipants`, `mysteryBoxContributions`, `mysteryBoxAllocations`, `mysteryBoxExchanges` |
| `POST /api/mystery-box/rounds/[roundId]/confirm-receipt` | `src/app/api/mystery-box/rounds/[roundId]/confirm-receipt/route.ts` | Same-Origin, Verified Auth, Recipient-Only | `mysteryBoxExchanges`, `mysteryBoxContributions`, `mysteryBoxAuditLogs`, `notifications` |
| `POST /api/uploads/item-image` | `src/app/api/uploads/item-image/route.ts` | Same-Origin, Verified Auth, Rate Limit (20/5m), MIME + Magic Bytes + 5 MB | Cloudinary Signed Upload |

### Admin API Routes (`Cache-Control: no-store, private`)
| Method & Endpoint | File | Auth / Guards | Firestore Collections Touched |
|---|---|---|---|
| `GET /api/admin/mystery-box/rounds` | `src/app/api/admin/mystery-box/rounds/route.ts` | Allowlisted Admin | `mysteryBoxRounds` |
| `POST /api/admin/mystery-box/rounds` | `src/app/api/admin/mystery-box/rounds/route.ts` | Same-Origin, Allowlisted Admin, Zod Schema | `mysteryBoxRounds`, `mysteryBoxAuditLogs` |
| `PATCH /api/admin/mystery-box/rounds/[roundId]` | `src/app/api/admin/mystery-box/rounds/[roundId]/route.ts` | Same-Origin, Allowlisted Admin, State Machine | `mysteryBoxRounds`, `mysteryBoxParticipants`, `mysteryBoxAuditLogs`, `notifications` |
| `GET /api/admin/mystery-box/rounds/[roundId]/details` | `src/app/api/admin/mystery-box/rounds/[roundId]/details/route.ts` | Allowlisted Admin | All 6 `mysteryBox*` collections |
| `POST /api/admin/mystery-box/contributions/[contributionId]/moderate` | `src/app/api/admin/mystery-box/contributions/[contributionId]/moderate/route.ts` | Same-Origin, Allowlisted Admin | `mysteryBoxContributions`, `mysteryBoxRounds`, `mysteryBoxAuditLogs`, `notifications` |
| `POST /api/admin/mystery-box/rounds/[roundId]/allocate` | `src/app/api/admin/mystery-box/rounds/[roundId]/allocate/route.ts` | Same-Origin, Allowlisted Admin, Atomic Transaction | `mysteryBoxRounds`, `mysteryBoxParticipants`, `mysteryBoxContributions`, `mysteryBoxAllocations`, `mysteryBoxExchanges`, `mysteryBoxAuditLogs`, `notifications` |
| `POST /api/admin/mystery-box/rounds/[roundId]/meetup` | `src/app/api/admin/mystery-box/rounds/[roundId]/meetup/route.ts` | Same-Origin, Allowlisted Admin | `mysteryBoxParticipants`, `mysteryBoxExchanges`, `mysteryBoxAuditLogs`, `notifications` |

---

## 2. Core Libraries, Components & Infrastructure

- **Types:** `src/types/mystery-box.ts`
- **Allocation Engine:** `src/lib/mystery-box/derangement.server.ts` (`uniform-fisher-yates-csprng-v2`, `crypto.randomInt`, `crypto.randomBytes`, SHA-256 snapshot hash)
- **Server Loaders & Cache:** `src/lib/mystery-box/rounds.server.ts` (`getPublicMysteryBoxRounds` with 120s Upstash Redis cache, `getMysteryBoxRoundById`, `getUserMysteryBoxState`)
- **UI Components:**
  - `src/components/mystery-box/MysteryGiftBox.tsx`
  - `src/components/mystery-box/MysteryBoxLandingView.tsx`
  - `src/components/mystery-box/RoundJoinActions.tsx`
  - `src/components/mystery-box/ContributionFormClient.tsx`
  - `src/components/mystery-box/MysteryRevealClient.tsx`
  - `src/components/admin/AdminMysteryBoxClient.tsx`
- **Security & SEO Config:** `firestore.rules`, `firestore.indexes.json`, `next.config.ts`, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/components/shell/navigation.config.ts`
