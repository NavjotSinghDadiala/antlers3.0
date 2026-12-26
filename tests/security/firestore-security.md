# Firestore Security Rules & Index Audit (`firestore-security.md`)

**Files Audited:** `firestore.rules`, `firestore.indexes.json`  
**Live Project Checked (Read-Only):** `antlers-5f64f` (`STANDARD / FIRESTORE_NATIVE`)

## 1. Collection-by-Collection Rule Review
- **Universal Write Lock:** Every collection in `firestore.rules` sets `allow write: if false;`. All mutations are strictly validated and executed server-side via Firebase Admin SDK route handlers.
- **`users/{userId}`:** `allow read: if isOwner(userId) || isAdmin();`
- **`legacyUsers/{legacyId}`:** `allow read, write: if false;` (server-only)
- **`items/{itemId}`:** Public read ONLY when `status == 'APPROVED'`, or owner/admin.
- **`borrows/{borrowId}` & `messages`:** Strictly scoped to `borrowerId`, `lenderId`, or `isAdmin()`.
- **`swaps/{swapId}` & `messages`:** Strictly scoped to `proposerId` or `recipientId`.
- **`notifications/{notificationId}`:** Strictly scoped to `resource.data.userId == request.auth.uid`.
- **`mysteryBoxRounds/{roundId}`:** Public read ONLY when `resource.data.status != 'DRAFT' || isAdmin()`.
- **`mysteryBoxParticipants`, `mysteryBoxContributions`, `mysteryBoxAllocations`, `mysteryBoxExchanges`, `mysteryBoxAuditLogs`:** All 5 set to `allow read, write: if false;` — zero client-side query surface, guaranteeing contributor identity can never leak via direct Firestore SDK calls.
- **Default Deny:** `match /{document=**} { allow read, write: if false; }`.

## 2. Live Deployment Status & Emulator Note
- **Live Status (`antlers-5f64f`):** Updated Mystery Box rules and composite indexes have **NOT** been deployed yet (awaiting explicit user approval). Current live default-deny rule safely blocks all client access to `mysteryBox*` collections in the meantime.
- **Firebase Emulator Tests:** Not executed locally (requires local Java Runtime + Emulator suite setup); rules were audited line-by-line and server-side RBAC/IDOR invariants were exercised via Vitest.
