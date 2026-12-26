import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthenticatedSession } from "@/lib/auth/session";

const mockGetServerSession = vi.fn<() => Promise<AuthenticatedSession | null>>();
const store = new Map<string, Record<string, unknown>>();
let autoIdCounter = 0;

function makeQuery(col: string, filters: Array<{ field: string; op: string; value: unknown }> = []) {
  return {
    where: (field: string, op: string, value: unknown) =>
      makeQuery(col, [...filters, { field, op, value }]),
    orderBy: () => makeQuery(col, filters),
    limit: () => makeQuery(col, filters),
    get: async () => {
      const docs: Array<{
        id: string;
        ref: { __key: string; id: string };
        data: () => Record<string, unknown>;
      }> = [];
      for (const [key, val] of store.entries()) {
        if (!key.startsWith(`${col}/`)) continue;
        const id = key.slice(col.length + 1);
        const matches = filters.every((f) => {
          if (f.op === "==") return val[f.field] === f.value;
          return true;
        });
        if (matches) {
          docs.push({ id, ref: { __key: key, id }, data: () => val });
        }
      }
      return { docs, empty: docs.length === 0, size: docs.length };
    },
  };
}

let txQueue: Promise<unknown> = Promise.resolve();

const mockDb = {
  collection: (col: string) => ({
    doc: (id?: string) => {
      const docId = id || `auto_${++autoIdCounter}`;
      const key = `${col}/${docId}`;
      return {
        __key: key,
        id: docId,
        get: async () => {
          const val = store.get(key);
          return { exists: Boolean(val), id: docId, data: () => val };
        },
        set: async (data: Record<string, unknown>) => {
          store.set(key, { ...data });
        },
        update: async (data: Record<string, unknown>) => {
          const prev = store.get(key) ?? {};
          store.set(key, { ...prev, ...data });
        },
        delete: async () => {
          store.delete(key);
        },
      };
    },
    where: (field: string, op: string, value: unknown) =>
      makeQuery(col, [{ field, op, value }]),
    orderBy: () => makeQuery(col, []),
    limit: () => makeQuery(col, []),
  }),
  runTransaction: async <T>(
    fn: (tx: {
      get: (ref: { __key: string; id: string }) => Promise<{
        exists: boolean;
        id: string;
        data: () => Record<string, unknown> | undefined;
      }>;
      set: (ref: { __key: string; id: string }, data: Record<string, unknown>) => void;
      update: (ref: { __key: string; id: string }, data: Record<string, unknown>) => void;
      delete: (ref: { __key: string; id: string }) => void;
    }) => Promise<T>
  ) => {
    const tx = {
      get: async (ref: { __key: string; id: string }) => {
        const val = store.get(ref.__key);
        return { exists: Boolean(val), id: ref.id, data: () => val };
      },
      set: (ref: { __key: string; id: string }, data: Record<string, unknown>) => {
        store.set(ref.__key, { ...data });
      },
      update: (ref: { __key: string; id: string }, data: Record<string, unknown>) => {
        const prev = store.get(ref.__key) ?? {};
        store.set(ref.__key, { ...prev, ...data });
      },
      delete: (ref: { __key: string; id: string }) => {
        store.delete(ref.__key);
      },
    };
    const run = async () => fn(tx);
    const result = txQueue.then(run, run);
    txQueue = result.catch(() => {});
    return result;
  },
};

vi.mock("@/lib/auth/session", () => ({
  getServerSession: () => mockGetServerSession(),
}));
vi.mock("@/lib/firebase/admin", () => ({
  getAdminDb: () => mockDb,
  isFirebaseAdminConfigured: () => true,
}));
vi.mock("@/lib/integrations/redis", () => ({
  isRedisConfigured: () => false,
  getRedisClient: () => null,
  getOrSetPublicCache: async <T>(_k: string, _ttl: number, loader: () => Promise<T>) =>
    loader(),
  invalidatePublicCache: vi.fn(async () => {}),
}));
vi.mock("@/lib/notifications/notify.server", () => ({
  createNotification: vi.fn(async () => {}),
}));
vi.mock("@/lib/integrations/cloudinary", () => ({
  deleteCloudinaryAsset: vi.fn(async () => {}),
  isTrustedCloudinaryUrl: (url: string) =>
    url.startsWith("https://res.cloudinary.com/"),
}));

const ADMIN_SESSION: AuthenticatedSession = {
  uid: "admin_1",
  email: "dadialanavjotsingh@gmail.com",
  emailVerified: true,
  displayName: "Admin Host",
  photoURL: null,
  role: "ADMIN",
  isAdmin: true,
};

function makeUserSession(idx: number): AuthenticatedSession {
  return {
    uid: `member_${idx}`,
    email: `member${idx}@example.com`,
    emailVerified: true,
    displayName: `Member ${idx}`,
    photoURL: null,
    role: "USER",
    isAdmin: false,
  };
}

function jsonRequest(url: string, method: string, body?: unknown) {
  return new Request(url, {
    method,
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      host: "localhost:3000",
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

describe("Mystery Box End-to-End API Integration & Privacy", () => {
  beforeEach(() => {
    store.clear();
    autoIdCounter = 0;
    mockGetServerSession.mockReset();
  });

  it("blocks non-admin users from creating rounds, moderating, allocating, and meetup ops", async () => {
    const { POST: createRound } = await import(
      "@/app/api/admin/mystery-box/rounds/route"
    );
    const { POST: allocate } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/allocate/route"
    );
    const { POST: meetup } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/meetup/route"
    );

    mockGetServerSession.mockResolvedValue(makeUserSession(1));

    const resCreate = await createRound(
      jsonRequest("http://localhost:3000/api/admin/mystery-box/rounds", "POST", {
        title: "Unauthorized Round",
        description: "Should fail with 403 for non-admin user.",
        registrationClosesAt: "2099-01-10T18:00",
        contributionDeadline: "2099-01-12T18:00",
        meetupDate: "2099-01-15",
        meetupLocation: "Campus Lawn",
      })
    );
    expect(resCreate.status).toBe(403);

    const resAlloc = await allocate(
      jsonRequest("http://localhost:3000/api/admin/mystery-box/rounds/r1/allocate", "POST"),
      { params: Promise.resolve({ roundId: "r1" }) }
    );
    expect(resAlloc.status).toBe(403);

    const resMeetup = await meetup(
      jsonRequest("http://localhost:3000/api/admin/mystery-box/rounds/r1/meetup", "POST", {
        action: "CHECK_IN",
        targetUid: "member_1",
      }),
      { params: Promise.resolve({ roundId: "r1" }) }
    );
    expect(resMeetup.status).toBe(403);
  });

  it("executes full lifecycle: create -> join -> contribute -> moderate -> lock allocate -> anonymous reveal -> meetup collect/distribute -> confirm receipt unlocks identity", async () => {
    const { POST: createRound } = await import(
      "@/app/api/admin/mystery-box/rounds/route"
    );
    const { POST: joinRound } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/join/route"
    );
    const { POST: contribute } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/contribute/route"
    );
    const { POST: moderate } = await import(
      "@/app/api/admin/mystery-box/contributions/[contributionId]/moderate/route"
    );
    const { POST: allocate } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/allocate/route"
    );
    const { GET: reveal } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/reveal/route"
    );
    const { POST: meetup } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/meetup/route"
    );
    const { POST: confirmReceipt } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/confirm-receipt/route"
    );

    // 1. Admin creates round
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    const createRes = await createRound(
      jsonRequest("http://localhost:3000/api/admin/mystery-box/rounds", "POST", {
        title: "Twilight Mystery Edition",
        description: "Bring one thoughtful, pre-loved treasure for the community meetup.",
        status: "REGISTRATION_OPEN",
        registrationClosesAt: "2099-05-01T18:00:00Z",
        contributionDeadline: "2099-05-05T18:00:00Z",
        meetupDate: "Sunday, 10 May · 4:00 PM",
        meetupLocation: "Courtyard Pavilion",
        maxParticipants: 10,
      })
    );
    expect(createRes.status).toBe(201);
    const createdJson = (await createRes.json()) as { data: { id: string } };
    const roundId = createdJson.data.id;

    // 2. Three members join & submit contributions
    const contribIds: string[] = [];
    for (const idx of [1, 2, 3]) {
      mockGetServerSession.mockResolvedValue(makeUserSession(idx));
      const jRes = await joinRound(
        jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/join`, "POST"),
        { params: Promise.resolve({ roundId }) }
      );
      expect(jRes.status).toBe(201);

      // Duplicate join must fail with 409
      const dupJoin = await joinRound(
        jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/join`, "POST"),
        { params: Promise.resolve({ roundId }) }
      );
      expect(dupJoin.status).toBe(409);

      const cRes = await contribute(
        jsonRequest(
          `http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`,
          "POST",
          {
            itemName: `Mystery Treasure #${idx}`,
            description: `A carefully kept collectible gift from participant ${idx}.`,
            category: "books",
            condition: "Like New",
            images: [
              {
                secureUrl: `https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/items/gift_${idx}.jpg`,
                publicId: `antlers3/items/gift_${idx}`,
              },
            ],
          }
        ),
        { params: Promise.resolve({ roundId }) }
      );
      expect(cRes.status).toBe(201);
      const cJson = (await cRes.json()) as { data: { id: string } };
      contribIds.push(cJson.data.id);

      // Duplicate contribution while PENDING must fail with 409
      const dupContrib = await contribute(
        jsonRequest(
          `http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`,
          "POST",
          {
            itemName: "Second Item Not Allowed",
            description: "Should be rejected by 1-item-per-round rule.",
            category: "books",
            condition: "Good",
            images: [
              {
                secureUrl: `https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/items/dup_${idx}.jpg`,
                publicId: `antlers3/items/dup_${idx}`,
              },
            ],
          }
        ),
        { params: Promise.resolve({ roundId }) }
      );
      expect(dupContrib.status).toBe(409);
    }

    // 3. Admin approves all 3 contributions
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    for (const cid of contribIds) {
      const mRes = await moderate(
        jsonRequest(
          `http://localhost:3000/api/admin/mystery-box/contributions/${cid}/moderate`,
          "POST",
          { decision: "APPROVE" }
        ),
        { params: Promise.resolve({ contributionId: cid }) }
      );
      expect(mRes.status).toBe(200);
    }

    // 4. Admin runs CSPRNG allocation & verifies lock prevents rerolls
    const allocRes = await allocate(
      jsonRequest(
        `http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/allocate`,
        "POST"
      ),
      { params: Promise.resolve({ roundId }) }
    );
    expect(allocRes.status).toBe(200);

    const rerollRes = await allocate(
      jsonRequest(
        `http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/allocate`,
        "POST"
      ),
      { params: Promise.resolve({ roundId }) }
    );
    expect(rerollRes.status).toBe(409);

    // 5. Recipient 1 calls GET /reveal -> MUST NOT contain contributorName before COMPLETED
    mockGetServerSession.mockResolvedValue(makeUserSession(1));
    const revealBeforeRes = await reveal(
      new Request(`http://localhost:3000/api/mystery-box/rounds/${roundId}/reveal`),
      { params: Promise.resolve({ roundId }) }
    );
    expect(revealBeforeRes.status).toBe(200);
    const revealBefore = (await revealBeforeRes.json()) as {
      data: {
        anonymousCode: string;
        itemName: string;
        contributorRevealed: boolean;
        contributorName?: string;
        exchangeStatus: string;
      };
    };
    expect(revealBefore.data.anonymousCode).toMatch(/^MB-/);
    expect(revealBefore.data.itemName).not.toBe("Mystery Treasure #1"); // never own item
    expect(revealBefore.data.contributorRevealed).toBe(false);
    expect(revealBefore.data.contributorName).toBeUndefined();

    // Unrelated user gets 403 on /reveal
    mockGetServerSession.mockResolvedValue(makeUserSession(99));
    const strangerReveal = await reveal(
      new Request(`http://localhost:3000/api/mystery-box/rounds/${roundId}/reveal`),
      { params: Promise.resolve({ roundId }) }
    );
    expect(strangerReveal.status).toBe(403);

    // 6. Meetup Desk: distribute before collect must fail (400), then collect -> distribute
    const exchangeId = `${roundId}_member_1`;
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);

    const earlyDist = await meetup(
      jsonRequest(
        `http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`,
        "POST",
        { action: "DISTRIBUTE_ITEM", exchangeId }
      ),
      { params: Promise.resolve({ roundId }) }
    );
    expect(earlyDist.status).toBe(400);

    const collectRes = await meetup(
      jsonRequest(
        `http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`,
        "POST",
        { action: "COLLECT_ITEM", exchangeId }
      ),
      { params: Promise.resolve({ roundId }) }
    );
    expect(collectRes.status).toBe(200);

    const distRes = await meetup(
      jsonRequest(
        `http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`,
        "POST",
        { action: "DISTRIBUTE_ITEM", exchangeId }
      ),
      { params: Promise.resolve({ roundId }) }
    );
    expect(distRes.status).toBe(200);

    // 7. Recipient 1 confirms physical receipt -> COMPLETED & contributorName revealed!
    mockGetServerSession.mockResolvedValue(makeUserSession(1));
    const confirmRes = await confirmReceipt(
      jsonRequest(
        `http://localhost:3000/api/mystery-box/rounds/${roundId}/confirm-receipt`,
        "POST"
      ),
      { params: Promise.resolve({ roundId }) }
    );
    expect(confirmRes.status).toBe(200);
    const confirmJson = (await confirmRes.json()) as {
      data: { status: string; contributorRevealed: boolean; contributorName: string };
    };
    expect(confirmJson.data.status).toBe("COMPLETED");
    expect(confirmJson.data.contributorRevealed).toBe(true);
    expect(confirmJson.data.contributorName).toMatch(/^Member [23]$/);

    // Duplicate confirm must fail with 409
    const dupConfirm = await confirmReceipt(
      jsonRequest(
        `http://localhost:3000/api/mystery-box/rounds/${roundId}/confirm-receipt`,
        "POST"
      ),
      { params: Promise.resolve({ roundId }) }
    );
    expect(dupConfirm.status).toBe(409);

    // Subsequent GET /reveal now reveals contributorName
    const revealAfterRes = await reveal(
      new Request(`http://localhost:3000/api/mystery-box/rounds/${roundId}/reveal`),
      { params: Promise.resolve({ roundId }) }
    );
    expect(revealAfterRes.status).toBe(200);
    const revealAfter = (await revealAfterRes.json()) as {
      data: { contributorRevealed: boolean; contributorName?: string };
    };
    expect(revealAfter.data.contributorRevealed).toBe(true);
    expect(revealAfter.data.contributorName).toBe(confirmJson.data.contributorName);
  });

  it("handles real-world failure scenarios: withdraw before/after allocation, rejected replacement, <2 eligible, closed contributions, concurrent allocation, invalid status transitions, and meetup exceptions", async () => {
    const { POST: createRound } = await import(
      "@/app/api/admin/mystery-box/rounds/route"
    );
    const { PATCH: updateRound } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/route"
    );
    const { POST: joinRound } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/join/route"
    );
    const { POST: withdrawRound } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/withdraw/route"
    );
    const { POST: contribute } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/contribute/route"
    );
    const { POST: moderate } = await import(
      "@/app/api/admin/mystery-box/contributions/[contributionId]/moderate/route"
    );
    const { POST: allocate } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/allocate/route"
    );
    const { POST: meetup } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/meetup/route"
    );
    const { POST: confirmReceipt } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/confirm-receipt/route"
    );

    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    const createRes = await createRound(
      jsonRequest("http://localhost:3000/api/admin/mystery-box/rounds", "POST", {
        title: "Resilience Audit Round",
        description: "Testing all failure and recovery paths cleanly.",
        status: "REGISTRATION_OPEN",
        registrationClosesAt: "2099-05-01T18:00:00Z",
        contributionDeadline: "2099-05-05T18:00:00Z",
        meetupDate: "Sunday, 10 May · 4:00 PM",
        meetupLocation: "Courtyard Pavilion",
        maxParticipants: 10,
      })
    );
    const roundId = ((await createRes.json()) as { data: { id: string } }).data.id;

    // 3 users join; user 3 withdraws before allocation
    for (const idx of [1, 2, 3]) {
      mockGetServerSession.mockResolvedValue(makeUserSession(idx));
      expect(
        (
          await joinRound(
            jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/join`, "POST"),
            { params: Promise.resolve({ roundId }) }
          )
        ).status
      ).toBe(201);
    }

    // User 1 submits & gets rejected -> submits replacement -> approved
    mockGetServerSession.mockResolvedValue(makeUserSession(1));
    const c1 = await contribute(
      jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`, "POST", {
        itemName: "Initial Gift",
        description: "First attempt that admin will reject for clearer photos.",
        category: "books",
        condition: "Good",
        images: [{ secureUrl: "https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/items/a.jpg", publicId: "antlers3/items/a" }],
      }),
      { params: Promise.resolve({ roundId }) }
    );
    expect(c1.status).toBe(201);
    const c1Id = ((await c1.json()) as { data: { id: string } }).data.id;

    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    expect(
      (
        await moderate(
          jsonRequest(`http://localhost:3000/api/admin/mystery-box/contributions/${c1Id}/moderate`, "POST", {
            decision: "REJECT",
            moderationNotes: "Please upload a clearer photo",
          }),
          { params: Promise.resolve({ contributionId: c1Id }) }
        )
      ).status
    ).toBe(200);

    // Replacement submission succeeds
    mockGetServerSession.mockResolvedValue(makeUserSession(1));
    expect(
      (
        await contribute(
          jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`, "POST", {
            itemName: "Replacement Gift 1",
            description: "Clear photo replacement hardcover art book.",
            category: "books",
            condition: "Like New",
            images: [{ secureUrl: "https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/items/a2.jpg", publicId: "antlers3/items/a2" }],
          }),
          { params: Promise.resolve({ roundId }) }
        )
      ).status
    ).toBe(201);

    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    expect(
      (
        await moderate(
          jsonRequest(`http://localhost:3000/api/admin/mystery-box/contributions/${c1Id}/moderate`, "POST", {
            decision: "APPROVE",
          }),
          { params: Promise.resolve({ contributionId: c1Id }) }
        )
      ).status
    ).toBe(200);

    // Fewer than 2 eligible participants -> allocate must return 400
    const underMinAlloc = await allocate(
      jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/allocate`, "POST"),
      { params: Promise.resolve({ roundId }) }
    );
    expect(underMinAlloc.status).toBe(400);

    // User 3 submits, gets approved, then withdraws -> approvedContributionCount must decrement
    mockGetServerSession.mockResolvedValue(makeUserSession(3));
    const c3 = await contribute(
      jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`, "POST", {
        itemName: "Withdrawing Gift 3",
        description: "User 3 will withdraw before allocation.",
        category: "books",
        condition: "Good",
        images: [{ secureUrl: "https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/items/c3.jpg", publicId: "antlers3/items/c3" }],
      }),
      { params: Promise.resolve({ roundId }) }
    );
    const c3Id = ((await c3.json()) as { data: { id: string } }).data.id;
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    await moderate(
      jsonRequest(`http://localhost:3000/api/admin/mystery-box/contributions/${c3Id}/moderate`, "POST", {
        decision: "APPROVE",
      }),
      { params: Promise.resolve({ contributionId: c3Id }) }
    );
    expect(store.get(`mysteryBoxRounds/${roundId}`)?.approvedContributionCount).toBe(2);

    mockGetServerSession.mockResolvedValue(makeUserSession(3));
    expect(
      (
        await withdrawRound(
          jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/withdraw`, "POST"),
          { params: Promise.resolve({ roundId }) }
        )
      ).status
    ).toBe(200);
    expect(store.get(`mysteryBoxRounds/${roundId}`)?.approvedContributionCount).toBe(1);

    // Admin closes contributions -> User 2 cannot contribute while CONTRIBUTION_CLOSED
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    await updateRound(
      jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}`, "PATCH", {
        status: "CONTRIBUTION_CLOSED",
      }),
      { params: Promise.resolve({ roundId }) }
    );
    mockGetServerSession.mockResolvedValue(makeUserSession(2));
    const closedContrib = await contribute(
      jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`, "POST", {
        itemName: "Late Gift 2",
        description: "Attempted while contributions are closed.",
        category: "books",
        condition: "Good",
        images: [{ secureUrl: "https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/items/b.jpg", publicId: "antlers3/items/b" }],
      }),
      { params: Promise.resolve({ roundId }) }
    );
    expect(closedContrib.status).toBe(400);

    // Admin re-opens registration -> User 2 contributes & gets approved
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    await updateRound(
      jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}`, "PATCH", {
        status: "REGISTRATION_OPEN",
      }),
      { params: Promise.resolve({ roundId }) }
    );
    mockGetServerSession.mockResolvedValue(makeUserSession(2));
    const c2 = await contribute(
      jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`, "POST", {
        itemName: "Approved Gift 2",
        description: "Ceramic pour-over coffee set in great condition.",
        category: "home_essentials",
        condition: "Like New",
        images: [{ secureUrl: "https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/items/b2.jpg", publicId: "antlers3/items/b2" }],
      }),
      { params: Promise.resolve({ roundId }) }
    );
    expect(c2.status).toBe(201);
    const c2Id = ((await c2.json()) as { data: { id: string } }).data.id;

    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    await moderate(
      jsonRequest(`http://localhost:3000/api/admin/mystery-box/contributions/${c2Id}/moderate`, "POST", {
        decision: "APPROVE",
      }),
      { params: Promise.resolve({ contributionId: c2Id }) }
    );

    // Concurrent allocation requests -> exactly one 200 and one 409
    const [a1, a2] = await Promise.all([
      allocate(
        jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/allocate`, "POST"),
        { params: Promise.resolve({ roundId }) }
      ),
      allocate(
        jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/allocate`, "POST"),
        { params: Promise.resolve({ roundId }) }
      ),
    ]);
    expect([a1.status, a2.status].sort()).toEqual([200, 409]);

    // Invalid status transition: ALLOCATED -> REGISTRATION_OPEN must fail with 400
    const badTransition = await updateRound(
      jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}`, "PATCH", {
        status: "REGISTRATION_OPEN",
      }),
      { params: Promise.resolve({ roundId }) }
    );
    expect(badTransition.status).toBe(400);

    // Withdrawal AFTER allocation must fail with 409
    mockGetServerSession.mockResolvedValue(makeUserSession(1));
    const lateWithdraw = await withdrawRound(
      jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/withdraw`, "POST"),
      { params: Promise.resolve({ roundId }) }
    );
    expect(lateWithdraw.status).toBe(409);

    // Check-in of withdrawn participant (member_3) must fail with 400
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    const withdrawnCheckIn = await meetup(
      jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
        action: "CHECK_IN",
        targetUid: "member_3",
      }),
      { params: Promise.resolve({ roundId }) }
    );
    expect(withdrawnCheckIn.status).toBe(400);

    // Meetup exception (ITEM_DAMAGED) -> recovery via COLLECT_ITEM -> confirm-receipt blocked before DISTRIBUTE_ITEM
    const exId = `${roundId}_member_1`;
    expect(
      (
        await meetup(
          jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
            action: "MARK_EXCEPTION",
            exchangeId: exId,
            exceptionType: "ITEM_DAMAGED",
            notes: "Box torn, contributor bringing replacement sleeve",
          }),
          { params: Promise.resolve({ roundId }) }
        )
      ).status
    ).toBe(200);

    // Recover via COLLECT_ITEM
    expect(
      (
        await meetup(
          jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
            action: "COLLECT_ITEM",
            exchangeId: exId,
          }),
          { params: Promise.resolve({ roundId }) }
        )
      ).status
    ).toBe(200);

    // Recipient cannot confirm receipt while ITEM_COLLECTED (not yet distributed)
    mockGetServerSession.mockResolvedValue(makeUserSession(1));
    const earlyConfirm = await confirmReceipt(
      jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/confirm-receipt`, "POST"),
      { params: Promise.resolve({ roundId }) }
    );
    expect(earlyConfirm.status).toBe(400);

    // Distribute -> Confirm -> MARK_EXCEPTION on COMPLETED must fail with 409
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    await meetup(
      jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
        action: "DISTRIBUTE_ITEM",
        exchangeId: exId,
      }),
      { params: Promise.resolve({ roundId }) }
    );
    mockGetServerSession.mockResolvedValue(makeUserSession(1));
    expect(
      (
        await confirmReceipt(
          jsonRequest(`http://localhost:3000/api/mystery-box/rounds/${roundId}/confirm-receipt`, "POST"),
          { params: Promise.resolve({ roundId }) }
        )
      ).status
    ).toBe(200);

    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    const lateException = await meetup(
      jsonRequest(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
        action: "MARK_EXCEPTION",
        exchangeId: exId,
        exceptionType: "RECIPIENT_NO_SHOW",
      }),
      { params: Promise.resolve({ roundId }) }
    );
    expect(lateException.status).toBe(409);

    // Audit log integrity: multiple immutable entries recorded for this round
    const auditEntries = Array.from(store.entries()).filter(
      ([k, v]) => k.startsWith("mysteryBoxAuditLogs/") && v.roundId === roundId
    );
    expect(auditEntries.length).toBeGreaterThanOrEqual(6);
  });
});
