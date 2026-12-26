# Mystery Box — Manual Acceptance Checklist (`08-manual-acceptance.md`)

Items below require live Google OAuth authentication, live Cloudinary uploads, or live Firestore rules deployment (blocked in automated CI by design — never faked).

## Pre-Release Infrastructure Step (Requires Explicit Approval)
- [ ] **MB-MAN-000:** Deploy updated `firestore.rules` and `firestore.indexes.json` to `antlers-5f64f`:
  ```powershell
  npx firebase-tools deploy --only firestore:rules,firestore:indexes --project antlers-5f64f
  ```
- [ ] **MB-MAN-001:** Deploy latest `main` build to Vercel.

## Live Two+ Account Browser Acceptance
- [ ] **MB-MAN-002 (Admin Round Creation):** Sign in as `dadialanavjotsingh@gmail.com` or `antlers.sharing@gmail.com` -> open `/admin/mystery-box` -> create a test round -> confirm it appears on `/games` spotlight and `/games/mystery-box`.
- [ ] **MB-MAN-003 (Multi-Photo Upload & Privacy URL Check):** Sign in with 2+ real test member accounts -> join round -> upload real JPEG/PNG photos on `/games/mystery-box/[roundId]/contribute` -> inspect DevTools Network response and verify `secureUrl` uses `antlers3/mystery-box/...` with **zero** Firebase UID in the URL.
- [ ] **MB-MAN-004 (Moderation & Replacement):** Reject one member's contribution with a reason -> verify rejection notice appears -> submit replacement photo -> approve all contributions.
- [ ] **MB-MAN-005 (Locked Allocation & Unboxing Reveal):** Run & lock allocation in `/admin/mystery-box` -> verify notification arrives -> open `/games/mystery-box/[roundId]/reveal` on desktop and mobile -> tap the velvet gift box -> verify lid-lift animation, light burst, anonymous `MB-XXXXXX` code, and **absence** of contributor identity.
- [ ] **MB-MAN-006 (Meetup Desk & Secret Contributor Reveal):** On mobile viewport in `/admin/mystery-box` Meetup Desk -> `Check In` -> `Collect & Tag Item` -> `Distribute to Recipient` -> as recipient tap **Confirm Physical Receipt & Reveal Contributor** -> verify secret contributor name unlocks and both members receive completion notifications/Brevo email.
- [ ] **MB-MAN-007 (Cleanup):** Delete or cancel any temporary test round after acceptance testing so production remains clean.
