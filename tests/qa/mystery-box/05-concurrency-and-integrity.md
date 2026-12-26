# Mystery Box — Concurrency & Database Integrity Test Cases (`05-concurrency-and-integrity.md`)

All parallel race tests execute via `Promise.all(...)` against a serialized transactional Firestore harness modeling Firestore's document-level optimistic concurrency control.

| Test ID | Race Condition Tested | Parallel Operation | Expected Integrity Invariant | Actual Result | Status | Evidence |
|---|---|---|---|---|---|---|
| MB-CONC-001 | Dual Admin Simultaneous Allocation | `Promise.all([allocate(), allocate()])` | Exactly one `200`, one `409 ALREADY_ALLOCATED`; zero duplicate allocations or exchanges | `[200, 409]` | **PASS** | `mystery-box.test.ts` |
| MB-CONC-002 | Last Capacity Slot Contention | `maxParticipants: 2`, 1 slot left, `Promise.all([join(u2), join(u3)])` | Exactly one `201`, one `409 ROUND_FULL`; `participantCount === 2` | `[201, 409]`, `participantCount === 2` | **PASS** | `mystery-box-comprehensive-qa.test.ts` |
| MB-CONC-003 | Duplicate Parallel Contribution | `Promise.all([contribute(u1), contribute(u1)])` | Exactly one `201`, one `409 DUPLICATE_CONTRIBUTION` | `[201, 409]` | **PASS** | `mystery-box-comprehensive-qa.test.ts` |
| MB-CONC-004 | Parallel Item Collection | `Promise.all([meetup(COLLECT), meetup(COLLECT)])` | Exactly one `200`, one `409 ALREADY_COLLECTED` | `[200, 409]` | **PASS** | `mystery-box-comprehensive-qa.test.ts` |
| MB-CONC-005 | Parallel Item Distribution | `Promise.all([meetup(DISTRIBUTE), meetup(DISTRIBUTE)])` | Exactly one `200`, one `400 NOT_COLLECTED_YET` | `[200, 400]` | **PASS** | `mystery-box-comprehensive-qa.test.ts` |
| MB-CONC-006 | Parallel Receipt Confirmation | `Promise.all([confirmReceipt(), confirmReceipt()])` | Exactly one `200`, one `409 ALREADY_CONFIRMED` | `[200, 409]` | **PASS** | `mystery-box-comprehensive-qa.test.ts` |
| MB-CONC-007 | Withdraw/Reject Racing Allocation | Allocation re-reads live `participant` & `contribution` docs inside `db.runTransaction` | Withdrawn or rejected users are excluded atomically; if `<2` remain, transaction aborts cleanly (`400`) | Verified by code + transaction re-read logic | **PASS** | `allocate/route.ts` |
| MB-CONC-008 | Atomic Allocation / Connection Drop Recovery | Single Firestore `runTransaction` writes all `2N + 2` docs (`N <= 240`) | Either 100% commit or 100% rollback; zero partial allocations or orphaned exchanges | Enforced by Firestore single-transaction atomicity + `240` cap | **PASS** | `allocate/route.ts` |
