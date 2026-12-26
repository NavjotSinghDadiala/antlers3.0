# Mystery Box — Full 4-Account Multi-Participant Workflow (`07-full-workflow.md`)

**Test ID:** `MB-E2E-FULL-001`  
**Implementation:** `src/app/api/__tests__/mystery-box-comprehensive-qa.test.ts`  
**Identities Simulated (Isolated In-Memory Test Environment — Zero Production Data Touched):**
- 1 Allowlisted Admin (`admin_host_1` / `dadialanavjotsingh@gmail.com`)
- 3 Verified Community Members (`secret_uid_1`, `secret_uid_2`, `secret_uid_3`)

## Step-by-Step Execution Trace

| Step | Actor | Operation | Verified Result |
|---|---|---|---|
| 1 | Admin | `POST /api/admin/mystery-box/rounds` (`REGISTRATION_OPEN`) | `201 Created`, round persisted |
| 2 | Members 1, 2, 3 | `POST /api/mystery-box/rounds/[id]/join` | All 3 return `201 Created` |
| 3 | Members 1, 2, 3 | `POST /api/mystery-box/rounds/[id]/contribute` (`Unique Gift #1..3`) | All 3 return `201 Created`, status `PENDING` |
| 4 | Admin | `POST /api/admin/mystery-box/contributions/[id]/moderate` (`APPROVE` x3) | All 3 return `200 OK` |
| 5 | Admin | `POST /api/admin/mystery-box/rounds/[id]/allocate` | `200 OK`, uniform CSPRNG derangement locked |
| 6 | Members 1, 2, 3 | `GET /api/mystery-box/rounds/[id]/reveal` | All 3 return `200 OK`; 3 distinct items; 0 self-assignments; raw JSON contains **zero** `secret_uid_`, `@antlers.test`, or `Community Member` strings |
| 7 | Admin | `PATCH /api/admin/mystery-box/rounds/[id]` (`MEETUP_ACTIVE`) | `200 OK` |
| 8 | Admin | `POST /meetup` (`CHECK_IN` -> `COLLECT_ITEM` -> `DISTRIBUTE_ITEM` x3) | All 9 operations return `200 OK` |
| 9 | Members 1, 2, 3 | `POST /api/mystery-box/rounds/[id]/confirm-receipt` | All 3 return `200 OK`, `status: "COMPLETED"`, `contributorRevealed: true`, 3 distinct secret contributors unlocked (zero self-matches) |
| 10 | Admin | `PATCH /api/admin/mystery-box/rounds/[id]` (`COMPLETED`) | `200 OK`, round finalized |

**Status:** **PASS** (Mocked-Firestore API Integration; live Google OAuth + real Cloudinary browser walkthrough tracked in `08-manual-acceptance.md`).
