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
const subStores = new Map<string, Map<string, Record<string, unknown>>>();
let autoId = 0;
let failTxOnWrite = false;

function getSubMap(parentKey: string, subCol: string) {
  const k = `${parentKey}/${subCol}`;
  if (!subStores.has(k)) subStores.set(k, new Map());
  return subStores.get(k)!;
}

function evalQuery(
  col: string,
  filters: Array<{ field: string; op: string; value: unknown }>
) {
  const prefix = `${col}/`;
  const docs: Array<{ id: string; data: () => Record<string, unknown> }> = [];
  for (const [k, val] of store.entries()) {
    if (!k.startsWith(prefix)) continue;
    const match = filters.every((f) => {
      const fv = val[f.field];
      if (f.op === "==") return fv === f.value;
      if (f.op === "in" && Array.isArray(f.value)) return f.value.includes(fv);
      return false;
    });
    if (match) {
      docs.push({ id: k.slice(prefix.length), data: () => val });
    }
  }
  return { docs, empty: docs.length === 0, size: docs.length };
}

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
        collection: (subCol: string) => ({
          doc: (subId: string) => ({
            __key: `${key}/${subCol}/${subId}`,
            __parentKey: key,
            __subCol: subCol,
            id: subId,
          }),
          limit: () => ({
            get: async () => {
              const map = getSubMap(key, subCol);
              const docs = Array.from(map.entries()).map(([did, val]) => ({
                id: did,
                data: () => val,
              }));
              return { docs, empty: docs.length === 0, size: docs.length };
            },
          }),
        }),
      };
    },
    where: (field: string, op: string, value: unknown) => {
      const filters: Array<{ field: string; op: string; value: unknown }> = [
        { field, op, value },
      ];
      const buildQuery = () => ({
        __isQuery: true as const,
        __col: col,
        __filters: [...filters],
        where: (f2: string, o2: string, v2: unknown) => {
          filters.push({ field: f2, op: o2, value: v2 });
          return buildQuery();
        },
        limit: () => buildQuery(),
        get: async () => evalQuery(col, filters),
      });
      return buildQuery();
    },
  }),
  runTransaction: async <T>(
    fn: (tx: {
      get: (
        ref:
          | { __key: string; __parentKey?: string; __subCol?: string; id: string }
          | { __isQuery: true; __col: string; __filters: Array<{ field: string; op: string; value: unknown }> }
      ) => Promise<unknown>;
      set: (
        ref: { __key: string; __parentKey?: string; __subCol?: string; id: string },
        data: Record<string, unknown>
      ) => void;
      update: (
        ref: { __key: string; __parentKey?: string; __subCol?: string; id: string },
        data: Record<string, unknown>
      ) => void;
      delete: (ref: { __key: string; __parentKey?: string; __subCol?: string; id: string }) => void;
    }) => Promise<T>
  ) => {
    const stagedWrites: Array<{
      op: "set" | "update" | "delete";
      ref: { __key: string; __parentKey?: string; __subCol?: string; id: string };
      data?: Record<string, unknown>;
    }> = [];
    let writeStarted = false;

    const tx = {
      get: async (
        ref:
          | { __key: string; __parentKey?: string; __subCol?: string; id: string }
          | { __isQuery: true; __col: string; __filters: Array<{ field: string; op: string; value: unknown }> }
      ) => {
        if (writeStarted) {
          throw new Error("FIRESTORE_TX_RULE_VIOLATION: tx.get called after a write");
        }
        if ("__isQuery" in ref) {
          return evalQuery(ref.__col, ref.__filters);
        }
        const val = ref.__parentKey
          ? getSubMap(ref.__parentKey, ref.__subCol!).get(ref.id)
          : store.get(ref.__key);
        return { exists: Boolean(val), id: ref.id, data: () => val };
      },
      set: (
        ref: { __key: string; __parentKey?: string; __subCol?: string; id: string },
        data: Record<string, unknown>
      ) => {
        writeStarted = true;
        stagedWrites.push({ op: "set", ref, data: { ...data } });
      },
      update: (
        ref: { __key: string; __parentKey?: string; __subCol?: string; id: string },
        data: Record<string, unknown>
      ) => {
        writeStarted = true;
        stagedWrites.push({ op: "update", ref, data: { ...data } });
      },
      delete: (ref: { __key: string; __parentKey?: string; __subCol?: string; id: string }) => {
        writeStarted = true;
        stagedWrites.push({ op: "delete", ref });
      },
    };

    const result = await fn(tx);
    if (failTxOnWrite) {
      throw new Error("Simulated Firestore transaction commit failure");
    }

    for (const w of stagedWrites) {
      if (w.ref.__parentKey) {
        const m = getSubMap(w.ref.__parentKey, w.ref.__subCol!);
        if (w.op === "set") m.set(w.ref.id, w.data!);
        else if (w.op === "update") m.set(w.ref.id, { ...(m.get(w.ref.id) ?? {}), ...w.data! });
        else if (w.op === "delete") m.delete(w.ref.id);
      } else {
        if (w.op === "set") store.set(w.ref.__key, w.data!);
        else if (w.op === "update")
          store.set(w.ref.__key, { ...(store.get(w.ref.__key) ?? {}), ...w.data! });
        else if (w.op === "delete") store.delete(w.ref.__key);
      }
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
vi.mock("@/lib/integrations/cloudinary", () => ({
  deleteCloudinaryAsset: vi.fn(async () => {}),
  isTrustedCloudinaryUrl: () => true,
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
    subStores.clear();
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

  it("Items PATCH/DELETE, Borrows action, Swaps action, Swap Event PATCH & Register POST/DELETE all co-commit monotonic outbox intents with read-before-write compliance", async () => {
    const { PATCH: patchItem, DELETE: deleteItem } = await import(
      "@/app/api/items/[itemId]/route"
    );
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");
    const { POST: swapAction } = await import("@/app/api/swaps/[swapId]/action/route");
    const { PATCH: patchEvent } = await import(
      "@/app/api/admin/swap-events/[eventId]/route"
    );
    const { POST: regEvent, DELETE: unregEvent } = await import(
      "@/app/api/swap-events/[eventId]/register/route"
    );

    // Seed items, borrow, swap, and swap event
    store.set("items/i1", { name: "Guitar", ownerId: "admin_1", status: "APPROVED", isAvailable: true });
    store.set("items/i2", { name: "Camera", ownerId: "u2", status: "APPROVED", isAvailable: true });
    store.set("items/i3", { name: "Tripod", ownerId: "admin_1", status: "APPROVED", isAvailable: true });
    store.set("borrows/b1", { itemId: "i1", itemName: "Guitar", lenderId: "admin_1", borrowerId: "u2", status: "PENDING" });
    store.set("swaps/s1", { targetItemId: "i1", offeredItemId: "i2", recipientId: "admin_1", proposerId: "u2", status: "PENDING" });
    store.set("swapEvents/ev1", { name: "Spring Swap", status: "REGISTRATION_OPEN", maxParticipants: 20, approvedParticipantCount: 0 });

    const itemsOutboxKey = `${CACHE_OUTBOX_COLLECTION}/${outboxDocIdFor("antlers3:public:items")}`;
    const swapsOutboxKey = `${CACHE_OUTBOX_COLLECTION}/${outboxDocIdFor("antlers3:public:swap-events")}`;

    // 1. Item PATCH -> intentVersion 1
    expect(
      (
        await patchItem(postReq("http://localhost:3000/api/items/i1", { location: "Sector 17" }, "PATCH"), {
          params: Promise.resolve({ itemId: "i1" }),
        })
      ).status
    ).toBe(200);
    expect(store.get(itemsOutboxKey)?.intentVersion).toBe(1);

    // 2. Borrow ACCEPT -> intentVersion 2
    expect(
      (
        await borrowAction(postReq("http://localhost:3000/api/borrows/b1/action", { action: "ACCEPT" }), {
          params: Promise.resolve({ borrowId: "b1" }),
        })
      ).status
    ).toBe(200);
    expect(store.get(itemsOutboxKey)?.intentVersion).toBe(2);

    // 3. Swap REJECT -> intentVersion 3
    expect(
      (
        await swapAction(postReq("http://localhost:3000/api/swaps/s1/action", { action: "REJECT" }), {
          params: Promise.resolve({ swapId: "s1" }),
        })
      ).status
    ).toBe(200);
    expect(store.get(itemsOutboxKey)?.intentVersion).toBe(3);

    // 4. Item DELETE on idle item i3 -> intentVersion 4 (i1 has active borrow b1 and is protected)
    expect(
      (
        await deleteItem(postReq("http://localhost:3000/api/items/i3", {}, "DELETE"), {
          params: Promise.resolve({ itemId: "i3" }),
        })
      ).status
    ).toBe(200);
    expect(store.get(itemsOutboxKey)?.intentVersion).toBe(4);
    expect(mockInvalidatePublicCache).toHaveBeenLastCalledWith("antlers3:public:items", {
      expectedOutboxVersion: 4,
    });

    // 5. Swap Event PATCH -> intentVersion 1
    expect(
      (
        await patchEvent(
          postReq("http://localhost:3000/api/admin/swap-events/ev1", { location: "Lawn" }, "PATCH"),
          { params: Promise.resolve({ eventId: "ev1" }) }
        )
      ).status
    ).toBe(200);
    expect(store.get(swapsOutboxKey)?.intentVersion).toBe(1);

    // 6. Swap Event Register POST -> intentVersion 2
    expect(
      (
        await regEvent(postReq("http://localhost:3000/api/swap-events/ev1/register", {}), {
          params: Promise.resolve({ eventId: "ev1" }),
        })
      ).status
    ).toBe(201);
    expect(store.get(swapsOutboxKey)?.intentVersion).toBe(2);

    // 7. Swap Event Register DELETE -> intentVersion 3
    expect(
      (
        await unregEvent(postReq("http://localhost:3000/api/swap-events/ev1/register", {}, "DELETE"), {
          params: Promise.resolve({ eventId: "ev1" }),
        })
      ).status
    ).toBe(200);
    expect(store.get(swapsOutboxKey)?.intentVersion).toBe(3);
    expect(mockInvalidatePublicCache).toHaveBeenLastCalledWith("antlers3:public:swap-events", {
      expectedOutboxVersion: 3,
    });
  });
});
