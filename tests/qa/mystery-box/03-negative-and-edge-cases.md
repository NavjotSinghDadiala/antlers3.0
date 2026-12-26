# Mystery Box — Negative, Invalid & Edge-Case Test Cases (`03-negative-and-edge-cases.md`)

| Test ID | Category | Invalid Input / Edge Case | Expected Result | Actual Result | Status | Evidence |
|---|---|---|---|---|---|---|
| MB-NEG-001 | Round Validation | Empty title (`""`) on `POST /api/admin/mystery-box/rounds` | `422` validation error, no doc created | `422` | **PASS** | `mystery-box-comprehensive-qa.test.ts` |
| MB-NEG-002 | Round Validation | `maxParticipants: 300` (> 240 Firestore atomic limit) | `422` validation error | `422` | **PASS** | `mystery-box-comprehensive-qa.test.ts` |
| MB-NEG-003 | Round Lifecycle | Invalid transition `ALLOCATED -> REGISTRATION_OPEN` | `400 INVALID_STATUS_TRANSITION` | `400` | **PASS** | `mystery-box.test.ts` |
| MB-NEG-004 | Participant | Duplicate join by already-registered member | `409 ALREADY_REGISTERED` | `409` | **PASS** | `mystery-box.test.ts` |
| MB-NEG-005 | Participant | Withdraw after allocation is locked | `409 ALLOCATION_LOCKED` | `409` | **PASS** | `mystery-box.test.ts` |
| MB-NEG-006 | Contribution | Duplicate contribution while `PENDING` | `409 DUPLICATE_CONTRIBUTION` | `409` | **PASS** | `mystery-box.test.ts` |
| MB-NEG-007 | Contribution | Submit contribution while round is `CONTRIBUTION_CLOSED` | `400 CONTRIBUTIONS_CLOSED` | `400` (bug found in prior audit, fixed & verified) | **PASS** | `mystery-box.test.ts` |
| MB-NEG-008 | Contribution | Untrusted third-party image URL (`https://evil.example/xss.png`) | `400 UNTRUSTED_IMAGE_URL` | `400` | **PASS** | `mystery-box-comprehensive-qa.test.ts` |
| MB-UPLOAD-001 | Upload Security | SVG file (`image/svg+xml` with `<script>`) | Rejected `400 INVALID_FILE_TYPE` | Rejected with `/unsupported image type/i` | **PASS** | `cloudinary-upload-security.test.ts` |
| MB-UPLOAD-002 | Upload Security | PDF file (`application/pdf`) | Rejected `400 INVALID_FILE_TYPE` | Rejected with `/unsupported image type/i` | **PASS** | `cloudinary-upload-security.test.ts` |
| MB-UPLOAD-003 | Upload Security | Windows EXE (`MZ...`) disguised as `image/jpeg` | Rejected `400 INVALID_FILE_SIGNATURE` | Rejected with `/valid image signature/i` | **PASS** | `cloudinary-upload-security.test.ts` |
| MB-UPLOAD-004 | Upload Security | Zero-byte file (`0 bytes`) | Rejected `400 INVALID_FILE_SIGNATURE` | Rejected with `/valid image signature/i` | **PASS** | `cloudinary-upload-security.test.ts` |
| MB-UPLOAD-005 | Upload Security | Truncated/corrupted PNG (`4 bytes`) | Rejected `400 INVALID_FILE_SIGNATURE` | Rejected with `/valid image signature/i` | **PASS** | `cloudinary-upload-security.test.ts` |
| MB-UPLOAD-006 | Upload Security | Oversized JPEG (`> 5 MB`) | Rejected `400 FILE_TOO_LARGE` | Rejected with `/maximum allowed size of 5 MB/i` | **PASS** | `cloudinary-upload-security.test.ts` |
| MB-ALLOC-002 | Allocation | 0 or 1 eligible participant | Rejected (`400 INSUFFICIENT_PARTICIPANTS` / throws) | Rejected cleanly | **PASS** | `derangement.test.ts`, `mystery-box.test.ts` |
| MB-ALLOC-003 | Allocation | Duplicate participant UID or duplicate contribution ID in pool | Throws error before any write | Rejected cleanly | **PASS** | `derangement.test.ts` |
| MB-ALLOC-004 | Allocation | Tampered self-assignment or missing entry passed to `validateDerangement` | Throws `/self-assignment/i` or `/mismatch/i` | Rejected cleanly | **PASS** | `derangement.test.ts` |
| MB-ALLOC-005 | Allocation | Allocation attempted twice (reroll attempt) | `409 ALREADY_ALLOCATED`, locked mapping untouched | `409` | **PASS** | `mystery-box.test.ts` |
| MB-MEETUP-002 | Meetup | `CHECK_IN` on withdrawn participant | `400 PARTICIPANT_NOT_REGISTERED` | `400` | **PASS** | `mystery-box.test.ts` |
| MB-MEETUP-003 | Meetup | `DISTRIBUTE_ITEM` before `COLLECT_ITEM` | `400 NOT_COLLECTED_YET` | `400` | **PASS** | `mystery-box.test.ts` |
| MB-MEETUP-004 | Meetup | `confirm-receipt` while `ITEM_COLLECTED` (before distribution) | `400 NOT_DISTRIBUTED_YET` | `400` | **PASS** | `mystery-box.test.ts` |
| MB-MEETUP-005 | Meetup | Duplicate `confirm-receipt` after `COMPLETED` | `409 ALREADY_CONFIRMED` | `409` | **PASS** | `mystery-box.test.ts` |
| MB-MEETUP-006 | Meetup | `MARK_EXCEPTION` on `COMPLETED` exchange | `409 ALREADY_COMPLETED` | `409` | **PASS** | `mystery-box.test.ts` |
| MB-MEETUP-007 | Meetup | `MARK_EXCEPTION` (`ITEM_DAMAGED`) followed by `COLLECT_ITEM` recovery | Recovers to `ITEM_COLLECTED`, clears exception fields, logs `recoveredFromException: true` | `200` + audit log recorded | **PASS** | `mystery-box.test.ts` |
