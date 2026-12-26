import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthenticatedSession } from "@/lib/auth/session";
import {
  CACHE_OUTBOX_COLLECTION,
  outboxDocIdFor,
} from "@/lib/integrations/cache-outbox.server";

const mockGetServerSession = vi.fn<() => Promise<AuthenticatedSession | null>>();
const mockInvalidatePublicCache = vi.fn<
  (key: string, opts?: { expectedOutboxVersion?: number }) => Promise<{ ok: boolean }>
>();

const store = new Map<string, Record<string, unknown>>();
let autoId = 0;
let failTxOnWrite = false;

const mockDb = {
  collection: (col: string) => ({
    doc: (id?: string) => {
      const docId = id || `auto_${++autoId}`;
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
    // Stage writes atomically so a thrown error rolls back EVERYTHING (true ACID transaction)
    const stagedWrites: Array<{ op: "set" | "update" | "delete"; key: string; data?: Record<string, unknown> }> = [];
    let writeStarted = false;

    const tx = {
      get: async (ref: { __key: string; id: string }) => {
        if (writeStarted) {
          throw new Error("FIRESTORE_TX_RULE_VIOLATION: tx.get called after a write");
        }
        const val = store.get(ref.__key);
        return { exists: Boolean(val), id: ref.id, data: () => val };
      },
      set: (ref: { __key: string; id: string }, data: Record<string, unknown>) => {
        writeStarted = true;
        stagedWrites.push({ op: "set", key: ref.__key, data: { ...data } });
      },
      update: (ref: { __key: string; id: string }, data: Record<string, unknown>) => {
        writeStarted = true;
        stagedWrites.push({ op: "update", key: ref.__key, data: { ...data } });
      },
      delete: (ref: { __key: string; id: string }) => {
        writeStarted = true;
        stagedWrites.push({ op: "delete", key: ref.__key });
      },
    };

    const result = await fn(tx);
    if (failTxOnWrite) {
      throw new Error("Simulated Firestore transaction commit failure");
    }

    for (const w of stagedWrites) {
      if (w.op === "set") store.set(w.key, w.data!);
      else if (w.op === "update") store.set(w.key, { ...(store.get(w.key) ?? {}), ...w.data! });
      else if (w.op === "delete") store.delete(w.key);
    }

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
  getOrSetPublicCache: async <T>(_k: string, _ttl: number, loader: () => Promise<T>) => loader(),
  invalidatePublicCache: (key: string, opts?: { expectedOutboxVersion?: number }) =>
    mockInvalidatePublicCache(key, opts),
}));
vi.mock("@/lib/notifications/notify.server", () => ({
  createNotification: vi.fn(async () => {}),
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

function postReq(url: string, body: unknown, method = "POST") {
  return new Request(url, {
    method,
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      host: "localhost:3000",
    },
    body: JSON.stringify(body),
  });
}

describe("Route-Level Atomic Business Mutation + Durable Outbox Co-Commit Verification", () => {
  beforeEach(() => {
    store.clear();
    autoId = 0;
    failTxOnWrite = false;
    mockGetServerSession.mockReset();
    mockInvalidatePublicCache.mockReset();
    mockInvalidatePublicCache.mockResolvedValue({ ok: true });
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
  });

  it("Items moderation commits item update AND PENDING outbox intent atomically; crash before Redis leaves discoverable PENDING intent; tx rollback leaves NEITHER committed", async () => {
    const { POST: moderateItem } = await import(
      "@/app/api/admin/items/[itemId]/moderate/route"
    );

    store.set("items/item_1", { name: "Vintage Lamp", status: "PENDING", ownerId: "u1" });

    // 1. Transaction failure leaves NEITHER item update NOR outbox intent committed
    failTxOnWrite = true;
    const failedRes = await moderateItem(
      postReq("http://localhost:3000/api/admin/items/item_1/moderate", { decision: "APPROVE" }),
      { params: Promise.resolve({ itemId: "item_1" }) }
    );
    expect(failedRes.status).toBe(500);
    expect(store.get("items/item_1")?.status).toBe("PENDING");
    expect(
      store.has(`${CACHE_OUTBOX_COLLECTION}/${outboxDocIdFor("antlers3:public:items")}`)
    ).toBe(false);

    // 2. Successful commit: even if invalidatePublicCache never runs (simulated crash),
    //    the PENDING outbox intent is ALREADY durably committed in Firestore!
    failTxOnWrite = false;
    mockInvalidatePublicCache.mockImplementationOnce(async () => {
      throw new Error("Simulated process termination before Redis call");
    });

    await moderateItem(
      postReq("http://localhost:3000/api/admin/items/item_1/moderate", { decision: "APPROVE" }),
      { params: Promise.resolve({ itemId: "item_1" }) }
    );

    expect(store.get("items/item_1")?.status).toBe("APPROVED");
    const outboxDoc = store.get(
      `${CACHE_OUTBOX_COLLECTION}/${outboxDocIdFor("antlers3:public:items")}`
    );
    expect(outboxDoc).toMatchObject({
      cacheKey: "antlers3:public:items",
      intentVersion: 1,
      status: "PENDING",
    });

    // 3. Second mutation increments intentVersion atomically to 2
    const res2 = await moderateItem(
      postReq("http://localhost:3000/api/admin/items/item_1/moderate", {
        decision: "REJECT",
        rejectionReason: "Damaged",
      }),
      { params: Promise.resolve({ itemId: "item_1" }) }
    );
    expect(res2.status).toBe(200);
    expect(
      store.get(`${CACHE_OUTBOX_COLLECTION}/${outboxDocIdFor("antlers3:public:items")}`)
        ?.intentVersion
    ).toBe(2);
    expect(mockInvalidatePublicCache).toHaveBeenLastCalledWith("antlers3:public:items", {
      expectedOutboxVersion: 2,
    });
  });

  it("Swap Event creation & Mystery Box round creation co-commit their respective outbox keys atomically (zero tx read-after-write violations)", async () => {
    const { POST: createSwapEvent } = await import("@/app/api/admin/swap-events/route");
    const { POST: createMysteryRound } = await import(
      "@/app/api/admin/mystery-box/rounds/route"
    );

    const evRes = await createSwapEvent(
      postReq("http://localhost:3000/api/admin/swap-events", {
        name: "Autumn Book Swap",
        description: "Bring your favorite pre-loved books for community exchange.",
        status: "REGISTRATION_OPEN",
      })
    );
    expect(evRes.status).toBe(201);
    expect(
      store.get(`${CACHE_OUTBOX_COLLECTION}/${outboxDocIdFor("antlers3:public:swap-events")}`)
    ).toMatchObject({
      cacheKey: "antlers3:public:swap-events",
      intentVersion: 1,
      status: "PENDING",
    });
    expect(mockInvalidatePublicCache).toHaveBeenCalledWith("antlers3:public:swap-events", {
      expectedOutboxVersion: 1,
    });

    const mbRes = await createMysteryRound(
      postReq("http://localhost:3000/api/admin/mystery-box/rounds", {
        title: "Solstice Mystery Box",
        description: "Thoughtful community mystery exchange meetup.",
        status: "REGISTRATION_OPEN",
        registrationClosesAt: "2099-06-01T18:00:00Z",
        contributionDeadline: "2099-06-05T18:00:00Z",
        meetupDate: "Sunday, 10 June",
        meetupLocation: "Main Courtyard",
      })
    );
    expect(mbRes.status).toBe(201);
    expect(
      store.get(
        `${CACHE_OUTBOX_COLLECTION}/${outboxDocIdFor("antlers3:public:mystery-box-rounds")}`
      )
    ).toMatchObject({
      cacheKey: "antlers3:public:mystery-box-rounds",
      intentVersion: 1,
      status: "PENDING",
    });
    expect(mockInvalidatePublicCache).toHaveBeenCalledWith(
      "antlers3:public:mystery-box-rounds",
      { expectedOutboxVersion: 1 }
    );
  });
});
