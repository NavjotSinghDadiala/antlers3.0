import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthenticatedSession } from "@/lib/auth/session";

/**
 * Deterministic Firestore Optimistic Concurrency Control (OCC) test harness
 * verifying that:
 * - DELETE /api/items/[itemId]
 * - PATCH  /api/items/[itemId]
 * - POST   /api/borrows/[borrowId]/action (ACCEPT)
 *
 * cannot interleave to produce an APPROVED borrow pointing to a deleted,
 * re-marked-available, or PENDING item.
 */

const mockGetServerSession = vi.fn<() => Promise<AuthenticatedSession | null>>();
const mockInvalidatePublicCache = vi.fn(async () => ({ ok: true }));

type DocData = Record<string, unknown>;
type QueryFilter = { field: string; op: string; value: unknown };
type QueryRef = { __isQuery: true; __col: string; __filters: QueryFilter[] };
type DocRef = { __key: string; id: string };

const store = new Map<string, DocData>();
const versions = new Map<string, number>();

function getVersion(key: string): number {
  return versions.get(key) ?? 0;
}

function bumpVersion(key: string): void {
  versions.set(key, getVersion(key) + 1);
}

function evalQuery(col: string, filters: QueryFilter[]) {
  const prefix = `${col}/`;
  const docs: Array<{ id: string; __key: string; data: () => DocData }> = [];
  for (const [k, val] of store.entries()) {
    if (!k.startsWith(prefix)) continue;
    const match = filters.every((f) => {
      const fv = val[f.field];
      if (f.op === "==") return fv === f.value;
      if (f.op === "in" && Array.isArray(f.value)) return f.value.includes(fv);
      return false;
    });
    if (match) {
      docs.push({ id: k.slice(prefix.length), __key: k, data: () => ({ ...val }) });
    }
  }
  return { docs, empty: docs.length === 0, size: docs.length };
}

// Deterministic concurrency hook: pauses the first attempt of tx #1 right after
// it finishes its reads and before it commits, letting tx #2 execute and commit
// concurrently, so tx #1 hits Firestore's OCC version conflict and retries.
let onBeforeCommitHook:
  | ((txId: number, attempt: number, readKeys: Set<string>) => Promise<void>)
  | null = null;
let txCounter = 0;
let conflictRetriesObserved = 0;

const mockDb = {
  collection: (col: string) => ({
    doc: (id: string): DocRef => ({
      __key: `${col}/${id}`,
      id,
    }),
    where: (field: string, op: string, value: unknown) => {
      const filters: QueryFilter[] = [{ field, op, value }];
      const buildQuery = () => ({
        __isQuery: true as const,
        __col: col,
        __filters: [...filters],
        where: (f2: string, o2: string, v2: unknown) => {
          filters.push({ field: f2, op: o2, value: v2 });
          return buildQuery();
        },
        limit: () => buildQuery(),
        orderBy: () => buildQuery(),
        get: async () => evalQuery(col, filters),
      });
      return buildQuery();
    },
  }),
  runTransaction: async <T>(
    fn: (tx: {
      get: (target: DocRef | QueryRef) => Promise<unknown>;
      set: (ref: DocRef, data: DocData) => void;
      update: (ref: DocRef, data: DocData) => void;
      delete: (ref: DocRef) => void;
    }) => Promise<T>
  ): Promise<T> => {
    const txId = ++txCounter;
    const MAX_ATTEMPTS = 5;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const readDocVersions = new Map<string, number>();
      const readQueries: Array<{ col: string; filters: QueryFilter[]; snapshotIds: string[] }> = [];
      const stagedWrites: Array<{ op: "set" | "update" | "delete"; ref: DocRef; data?: DocData }> =
        [];
      let writeStarted = false;

      const tx = {
        get: async (target: DocRef | QueryRef) => {
          if (writeStarted) {
            throw new Error("FIRESTORE_TX_RULE_VIOLATION: tx.get called after a write");
          }
          if ("__isQuery" in target) {
            const res = evalQuery(target.__col, target.__filters);
            readQueries.push({
              col: target.__col,
              filters: target.__filters,
              snapshotIds: res.docs.map((d) => d.id).sort(),
            });
            for (const d of res.docs) {
              if (!readDocVersions.has(d.__key)) {
                readDocVersions.set(d.__key, getVersion(d.__key));
              }
            }
            return res;
          }
          if (!readDocVersions.has(target.__key)) {
            readDocVersions.set(target.__key, getVersion(target.__key));
          }
          const val = store.get(target.__key);
          return { exists: Boolean(val), id: target.id, data: () => (val ? { ...val } : undefined) };
        },
        set: (ref: DocRef, data: DocData) => {
          writeStarted = true;
          stagedWrites.push({ op: "set", ref, data: { ...data } });
        },
        update: (ref: DocRef, data: DocData) => {
          writeStarted = true;
          stagedWrites.push({ op: "update", ref, data: { ...data } });
        },
        delete: (ref: DocRef) => {
          writeStarted = true;
          stagedWrites.push({ op: "delete", ref });
        },
      };

      const result = await fn(tx);

      if (onBeforeCommitHook) {
        await onBeforeCommitHook(txId, attempt, new Set(readDocVersions.keys()));
      }

      // Firestore OCC conflict detection:
      // 1. Any document read via tx.get(docRef) changed version since read.
      // 2. Any query read via tx.get(query) now returns a different result set.
      let conflict = false;
      for (const [key, ver] of readDocVersions.entries()) {
        if (getVersion(key) !== ver) {
          conflict = true;
          break;
        }
      }
      if (!conflict) {
        for (const q of readQueries) {
          const currentIds = evalQuery(q.col, q.filters)
            .docs.map((d) => d.id)
            .sort();
          if (JSON.stringify(currentIds) !== JSON.stringify(q.snapshotIds)) {
            conflict = true;
            break;
          }
        }
      }

      if (conflict) {
        conflictRetriesObserved++;
        continue;
      }

      // Atomic commit of staged writes
      for (const w of stagedWrites) {
        if (w.op === "set") {
          store.set(w.ref.__key, { ...w.data! });
        } else if (w.op === "update") {
          const prev = store.get(w.ref.__key) ?? {};
          store.set(w.ref.__key, { ...prev, ...w.data! });
        } else if (w.op === "delete") {
          store.delete(w.ref.__key);
        }
        bumpVersion(w.ref.__key);
      }

      return result;
    }

    throw new Error("ABORTED: Transaction exceeded max OCC retries");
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
  getOrSetPublicCache: async <T>(_key: string, _ttl: number, loader: () => Promise<T>) =>
    loader(),
  invalidatePublicCache: (...args: unknown[]) => mockInvalidatePublicCache(...(args as [])),
}));
vi.mock("@/lib/notifications/notify.server", () => ({
  createNotification: vi.fn(async () => {}),
}));
vi.mock("@/lib/integrations/cloudinary", () => ({
  deleteCloudinaryAsset: vi.fn(async () => {}),
  isTrustedCloudinaryUrl: () => true,
}));

const OWNER_SESSION: AuthenticatedSession = {
  uid: "owner_1",
  email: "owner@example.com",
  emailVerified: true,
  displayName: "Item Owner",
  photoURL: null,
  role: "USER",
  isAdmin: false,
};

function makeReq(url: string, method: string, body?: unknown) {
  return new Request(url, {
    method,
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      host: "localhost:3000",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Concurrency Safety: Item PATCH/DELETE vs Borrow ACCEPT", () => {
  beforeEach(() => {
    store.clear();
    versions.clear();
    onBeforeCommitHook = null;
    txCounter = 0;
    conflictRetriesObserved = 0;
    mockGetServerSession.mockReset();
    mockGetServerSession.mockResolvedValue(OWNER_SESSION);
    mockInvalidatePublicCache.mockClear();

    store.set("items/item_1", {
      name: "Acoustic Guitar",
      description: "Well-maintained acoustic guitar for community lending.",
      category: "musical_instruments",
      ownerId: "owner_1",
      status: "APPROVED",
      isAvailable: true,
    });
    store.set("borrows/borrow_1", {
      itemId: "item_1",
      itemName: "Acoustic Guitar",
      lenderId: "owner_1",
      borrowerId: "borrower_1",
      status: "PENDING",
    });
  });

  it("DELETE starts first, Borrow ACCEPT commits mid-flight -> DELETE retries on OCC conflict and fails with 409 (item preserved)", async () => {
    const { DELETE: deleteItem } = await import("@/app/api/items/[itemId]/route");
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    let acceptPromise: Promise<Response> | null = null;

    // Pause DELETE's first transaction attempt right before commit, run ACCEPT to completion
    onBeforeCommitHook = async (txId, attempt) => {
      if (txId === 1 && attempt === 1) {
        acceptPromise = borrowAction(
          makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
            action: "ACCEPT",
          }),
          { params: Promise.resolve({ borrowId: "borrow_1" }) }
        );
        await acceptPromise;
      }
    };

    const deleteRes = await deleteItem(
      makeReq("http://localhost:3000/api/items/item_1", "DELETE"),
      { params: Promise.resolve({ itemId: "item_1" }) }
    );
    const acceptRes = await acceptPromise!;

    expect(conflictRetriesObserved).toBeGreaterThanOrEqual(1);
    expect(acceptRes.status).toBe(200);
    expect(deleteRes.status).toBe(409);

    // Invariant: APPROVED borrow points to an existing, unavailable item
    expect(store.get("borrows/borrow_1")?.status).toBe("APPROVED");
    expect(store.has("items/item_1")).toBe(true);
    expect(store.get("items/item_1")?.isAvailable).toBe(false);
  });

  it("Borrow ACCEPT starts first, DELETE commits mid-flight -> ACCEPT retries on OCC conflict and fails with 409 (no orphaned APPROVED borrow)", async () => {
    const { DELETE: deleteItem } = await import("@/app/api/items/[itemId]/route");
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    let deletePromise: Promise<Response> | null = null;

    // Pause ACCEPT's first transaction attempt right before commit, run DELETE to completion
    onBeforeCommitHook = async (txId, attempt) => {
      if (txId === 1 && attempt === 1) {
        deletePromise = deleteItem(
          makeReq("http://localhost:3000/api/items/item_1", "DELETE"),
          { params: Promise.resolve({ itemId: "item_1" }) }
        );
        await deletePromise;
      }
    };

    const acceptRes = await borrowAction(
      makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
        action: "ACCEPT",
      }),
      { params: Promise.resolve({ borrowId: "borrow_1" }) }
    );
    const deleteRes = await deletePromise!;

    expect(conflictRetriesObserved).toBeGreaterThanOrEqual(1);
    expect(deleteRes.status).toBe(200);
    expect(acceptRes.status).toBe(409);

    // Invariant: item is deleted AND borrow was NOT approved
    expect(store.has("items/item_1")).toBe(false);
    expect(store.get("borrows/borrow_1")?.status).toBe("PENDING");
  });

  it("PATCH (isAvailable: true) starts first, Borrow ACCEPT commits mid-flight -> PATCH retries and fails with 409 (cannot re-open borrowed item)", async () => {
    const { PATCH: patchItem } = await import("@/app/api/items/[itemId]/route");
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    let acceptPromise: Promise<Response> | null = null;

    onBeforeCommitHook = async (txId, attempt) => {
      if (txId === 1 && attempt === 1) {
        acceptPromise = borrowAction(
          makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
            action: "ACCEPT",
          }),
          { params: Promise.resolve({ borrowId: "borrow_1" }) }
        );
        await acceptPromise;
      }
    };

    const patchRes = await patchItem(
      makeReq("http://localhost:3000/api/items/item_1", "PATCH", { isAvailable: true }),
      { params: Promise.resolve({ itemId: "item_1" }) }
    );
    const acceptRes = await acceptPromise!;

    expect(conflictRetriesObserved).toBeGreaterThanOrEqual(1);
    expect(acceptRes.status).toBe(200);
    expect(patchRes.status).toBe(409);

    // Invariant: APPROVED borrow cannot coexist with isAvailable: true
    expect(store.get("borrows/borrow_1")?.status).toBe("APPROVED");
    expect(store.get("items/item_1")?.isAvailable).toBe(false);
  });

  it("PATCH (substantive edit -> PENDING) starts first, Borrow ACCEPT commits mid-flight -> PATCH retries and fails with 409 (item stays APPROVED)", async () => {
    const { PATCH: patchItem } = await import("@/app/api/items/[itemId]/route");
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    let acceptPromise: Promise<Response> | null = null;

    onBeforeCommitHook = async (txId, attempt) => {
      if (txId === 1 && attempt === 1) {
        acceptPromise = borrowAction(
          makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
            action: "ACCEPT",
          }),
          { params: Promise.resolve({ borrowId: "borrow_1" }) }
        );
        await acceptPromise;
      }
    };

    const patchRes = await patchItem(
      makeReq("http://localhost:3000/api/items/item_1", "PATCH", {
        name: "Renamed Electric Guitar",
      }),
      { params: Promise.resolve({ itemId: "item_1" }) }
    );
    const acceptRes = await acceptPromise!;

    expect(conflictRetriesObserved).toBeGreaterThanOrEqual(1);
    expect(acceptRes.status).toBe(200);
    expect(patchRes.status).toBe(409);

    // Invariant: APPROVED borrow cannot point to a demoted PENDING item
    expect(store.get("borrows/borrow_1")?.status).toBe("APPROVED");
    expect(store.get("items/item_1")?.status).toBe("APPROVED");
    expect(store.get("items/item_1")?.isAvailable).toBe(false);
  });

  it("Borrow ACCEPT starts first, PATCH (substantive edit -> PENDING) commits mid-flight -> ACCEPT retries and fails with 409 (no APPROVED borrow on PENDING item)", async () => {
    const { PATCH: patchItem } = await import("@/app/api/items/[itemId]/route");
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    let patchPromise: Promise<Response> | null = null;

    onBeforeCommitHook = async (txId, attempt) => {
      if (txId === 1 && attempt === 1) {
        patchPromise = patchItem(
          makeReq("http://localhost:3000/api/items/item_1", "PATCH", {
            name: "Renamed Electric Guitar",
          }),
          { params: Promise.resolve({ itemId: "item_1" }) }
        );
        await patchPromise;
      }
    };

    const acceptRes = await borrowAction(
      makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
        action: "ACCEPT",
      }),
      { params: Promise.resolve({ borrowId: "borrow_1" }) }
    );
    const patchRes = await patchPromise!;

    expect(conflictRetriesObserved).toBeGreaterThanOrEqual(1);
    expect(patchRes.status).toBe(200);
    expect(acceptRes.status).toBe(409);

    // Invariant: item is PENDING re-moderation and borrow was NOT approved
    expect(store.get("items/item_1")?.status).toBe("PENDING");
    expect(store.get("borrows/borrow_1")?.status).toBe("PENDING");
  });

  it("Borrow ACCEPT starts first, PATCH (isAvailable: false) commits mid-flight -> ACCEPT retries and fails with 409 (no APPROVED borrow on unavailable item)", async () => {
    const { PATCH: patchItem } = await import("@/app/api/items/[itemId]/route");
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    let patchPromise: Promise<Response> | null = null;

    onBeforeCommitHook = async (txId, attempt) => {
      if (txId === 1 && attempt === 1) {
        patchPromise = patchItem(
          makeReq("http://localhost:3000/api/items/item_1", "PATCH", {
            isAvailable: false,
          }),
          { params: Promise.resolve({ itemId: "item_1" }) }
        );
        await patchPromise;
      }
    };

    const acceptRes = await borrowAction(
      makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
        action: "ACCEPT",
      }),
      { params: Promise.resolve({ borrowId: "borrow_1" }) }
    );
    const patchRes = await patchPromise!;

    expect(conflictRetriesObserved).toBeGreaterThanOrEqual(1);
    expect(patchRes.status).toBe(200);
    expect(acceptRes.status).toBe(409);

    // Invariant: item is unavailable and borrow was NOT approved
    expect(store.get("items/item_1")?.isAvailable).toBe(false);
    expect(store.get("borrows/borrow_1")?.status).toBe("PENDING");
  });

  it("Two concurrent ACCEPT calls on different pending borrows for the same item -> OCC allows only one, rejects second with 409", async () => {
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    // Add a second competing pending borrow request for the exact same item
    store.set("borrows/borrow_2", {
      itemId: "item_1",
      itemName: "Acoustic Guitar",
      lenderId: "owner_1",
      borrowerId: "borrower_2",
      status: "PENDING",
    });
    bumpVersion("borrows/borrow_2");

    let secondAcceptPromise: Promise<Response> | null = null;

    onBeforeCommitHook = async (txId, attempt) => {
      if (txId === 1 && attempt === 1) {
        secondAcceptPromise = borrowAction(
          makeReq("http://localhost:3000/api/borrows/borrow_2/action", "POST", {
            action: "ACCEPT",
          }),
          { params: Promise.resolve({ borrowId: "borrow_2" }) }
        );
        await secondAcceptPromise;
      }
    };

    const firstAcceptRes = await borrowAction(
      makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
        action: "ACCEPT",
      }),
      { params: Promise.resolve({ borrowId: "borrow_1" }) }
    );
    const secondAcceptRes = await secondAcceptPromise!;

    expect(conflictRetriesObserved).toBeGreaterThanOrEqual(1);
    expect(secondAcceptRes.status).toBe(200);
    expect(firstAcceptRes.status).toBe(409);

    // Invariant: item is unavailable and ONLY borrow_2 was approved (no double booking)
    expect(store.get("items/item_1")?.isAvailable).toBe(false);
    expect(store.get("borrows/borrow_2")?.status).toBe("APPROVED");
    expect(store.get("borrows/borrow_1")?.status).toBe("PENDING");
  });

  it("POST /api/borrows rejects new borrow request with 409 once item isAvailable is false", async () => {
    const { POST: createBorrow } = await import("@/app/api/borrows/route");

    // Mark item unavailable (as happens immediately upon ACCEPT)
    store.set("items/item_1", {
      ...store.get("items/item_1")!,
      isAvailable: false,
    });
    bumpVersion("items/item_1");

    // Authenticate as another user trying to borrow the already-lent item
    mockGetServerSession.mockResolvedValue({
      uid: "borrower_3",
      email: "borrower3@example.com",
      displayName: "Borrower Three",
      photoURL: null,
      emailVerified: true,
      role: "USER",
      isAdmin: false,
    });

    const res = await createBorrow(
      makeReq("http://localhost:3000/api/borrows", "POST", {
        itemId: "item_1",
        message: "Can I borrow this?",
      })
    );

    expect(res.status).toBe(409);
    const body = await res.json();
    expect(JSON.stringify(body)).toMatch(/unavailable/i);
  });

  it("getPublicApprovedItems hides unavailable (accepted/borrowed) items and restores them when available again", async () => {
    const { getPublicApprovedItems } = await import("@/lib/items/public-items.server");

    // Initially item_1 is APPROVED and isAvailable: true
    const before = await getPublicApprovedItems();
    expect(before.items.map((i) => i.id)).toContain("item_1");

    // Simulate lender accepting borrow -> item becomes isAvailable: false
    store.set("items/item_1", {
      ...store.get("items/item_1")!,
      isAvailable: false,
    });
    const whileBorrowed = await getPublicApprovedItems();
    expect(whileBorrowed.items.map((i) => i.id)).not.toContain("item_1");

    // Simulate item returned -> item becomes isAvailable: true again
    store.set("items/item_1", {
      ...store.get("items/item_1")!,
      isAvailable: true,
    });
    const afterReturn = await getPublicApprovedItems();
    expect(afterReturn.items.map((i) => i.id)).toContain("item_1");
  });

  it("CONFIRM_RETURN restores isAvailable=true when no conflicting active borrow or accepted swap exists", async () => {
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    store.set("items/item_1", {
      ...store.get("items/item_1")!,
      isAvailable: false,
    });
    store.set("borrows/borrow_1", {
      itemId: "item_1",
      itemName: "Acoustic Guitar",
      lenderId: "owner_1",
      borrowerId: "borrower_1",
      status: "RETURN_INITIATED",
      borrowerConfirmedReturn: true,
      lenderConfirmedReturn: false,
    });

    const res = await borrowAction(
      makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
        action: "CONFIRM_RETURN",
      }),
      { params: Promise.resolve({ borrowId: "borrow_1" }) }
    );

    expect(res.status).toBe(200);
    expect(store.get("borrows/borrow_1")?.status).toBe("RETURNED");
    expect(store.get("items/item_1")?.isAvailable).toBe(true);
  });

  it("CONFIRM_RETURN keeps isAvailable=false when another active borrow or accepted swap exists for the same item", async () => {
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    store.set("items/item_1", {
      ...store.get("items/item_1")!,
      isAvailable: false,
    });
    store.set("borrows/borrow_1", {
      itemId: "item_1",
      itemName: "Acoustic Guitar",
      lenderId: "owner_1",
      borrowerId: "borrower_1",
      status: "RETURN_INITIATED",
      borrowerConfirmedReturn: true,
      lenderConfirmedReturn: false,
    });
    // Conflicting accepted swap referencing item_1
    store.set("swaps/swap_conflict", {
      targetItemId: "item_1",
      offeredItemId: "item_99",
      status: "ACCEPTED",
    });

    const res = await borrowAction(
      makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
        action: "CONFIRM_RETURN",
      }),
      { params: Promise.resolve({ borrowId: "borrow_1" }) }
    );

    expect(res.status).toBe(200);
    expect(store.get("borrows/borrow_1")?.status).toBe("RETURNED");
    // Must remain unavailable due to conflicting ACCEPTED swap
    expect(store.get("items/item_1")?.isAvailable).toBe(false);
  });

  it("CANCEL of an APPROVED borrow keeps isAvailable=false when another active borrow exists for the same item", async () => {
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    store.set("items/item_1", {
      ...store.get("items/item_1")!,
      isAvailable: false,
    });
    store.set("borrows/borrow_1", {
      itemId: "item_1",
      itemName: "Acoustic Guitar",
      lenderId: "owner_1",
      borrowerId: "borrower_1",
      status: "APPROVED",
    });
    // Another active borrow on the same item
    store.set("borrows/borrow_other", {
      itemId: "item_1",
      itemName: "Acoustic Guitar",
      lenderId: "owner_1",
      borrowerId: "borrower_2",
      status: "ACTIVE",
    });

    mockGetServerSession.mockResolvedValue({
      uid: "borrower_1",
      email: "borrower1@example.com",
      displayName: "Borrower One",
      photoURL: null,
      emailVerified: true,
      role: "USER",
      isAdmin: false,
    });

    const res = await borrowAction(
      makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
        action: "CANCEL",
      }),
      { params: Promise.resolve({ borrowId: "borrow_1" }) }
    );

    expect(res.status).toBe(200);
    expect(store.get("borrows/borrow_1")?.status).toBe("CANCELLED");
    expect(store.get("items/item_1")?.isAvailable).toBe(false);
  });

  it("CONFIRM_RETURN starts first, a conflicting ACCEPTED swap commits mid-flight -> OCC retries CONFIRM_RETURN and keeps isAvailable=false", async () => {
    const { POST: borrowAction } = await import("@/app/api/borrows/[borrowId]/action/route");

    store.set("items/item_1", {
      ...store.get("items/item_1")!,
      isAvailable: false,
    });
    store.set("borrows/borrow_1", {
      itemId: "item_1",
      itemName: "Acoustic Guitar",
      lenderId: "owner_1",
      borrowerId: "borrower_1",
      status: "RETURN_INITIATED",
      borrowerConfirmedReturn: true,
      lenderConfirmedReturn: false,
    });

    onBeforeCommitHook = async (txId, attempt) => {
      if (txId === 1 && attempt === 1) {
        // Simulate a concurrent reservation committing mid-flight before CONFIRM_RETURN commits
        store.set("swaps/swap_midflight", {
          targetItemId: "item_1",
          offeredItemId: "item_99",
          status: "ACCEPTED",
        });
        bumpVersion("swaps/swap_midflight");
      }
    };

    const res = await borrowAction(
      makeReq("http://localhost:3000/api/borrows/borrow_1/action", "POST", {
        action: "CONFIRM_RETURN",
      }),
      { params: Promise.resolve({ borrowId: "borrow_1" }) }
    );

    expect(conflictRetriesObserved).toBeGreaterThanOrEqual(1);
    expect(res.status).toBe(200);
    expect(store.get("borrows/borrow_1")?.status).toBe("RETURNED");
    // Invariant: OCC retry observed the newly committed ACCEPTED swap and kept item unavailable
    expect(store.get("items/item_1")?.isAvailable).toBe(false);
  });

  it("CANCEL of ACCEPTED swap keeps item with active borrow unavailable while restoring the non-conflicting item", async () => {
    const { POST: swapAction } = await import("@/app/api/swaps/[swapId]/action/route");

    store.set("items/item_1", {
      ...store.get("items/item_1")!,
      isAvailable: false,
    });
    store.set("items/item_2", {
      name: "DSLR Camera",
      ownerId: "user_2",
      status: "APPROVED",
      isAvailable: false,
    });
    store.set("swaps/swap_1", {
      proposerId: "owner_1",
      recipientId: "user_2",
      offeredItemId: "item_1",
      offeredItemName: "Acoustic Guitar",
      targetItemId: "item_2",
      targetItemName: "DSLR Camera",
      status: "ACCEPTED",
    });
    // Conflicting active borrow on target item (item_2), none on offered item (item_1)
    store.set("borrows/borrow_conflict_2", {
      itemId: "item_2",
      lenderId: "user_2",
      borrowerId: "borrower_9",
      status: "ACTIVE",
    });

    const res = await swapAction(
      makeReq("http://localhost:3000/api/swaps/swap_1/action", "POST", {
        action: "CANCEL",
      }),
      { params: Promise.resolve({ swapId: "swap_1" }) }
    );

    expect(res.status).toBe(200);
    expect(store.get("swaps/swap_1")?.status).toBe("CANCELLED");
    expect(store.get("items/item_1")?.isAvailable).toBe(true);
    expect(store.get("items/item_2")?.isAvailable).toBe(false);
  });

  it("CANCEL of ACCEPTED swap starts first, conflicting ACTIVE borrow commits mid-flight -> OCC retries and keeps reserved item unavailable", async () => {
    const { POST: swapAction } = await import("@/app/api/swaps/[swapId]/action/route");

    store.set("items/item_1", {
      ...store.get("items/item_1")!,
      isAvailable: false,
    });
    store.set("items/item_2", {
      name: "DSLR Camera",
      ownerId: "user_2",
      status: "APPROVED",
      isAvailable: false,
    });
    store.set("swaps/swap_1", {
      proposerId: "owner_1",
      recipientId: "user_2",
      offeredItemId: "item_1",
      offeredItemName: "Acoustic Guitar",
      targetItemId: "item_2",
      targetItemName: "DSLR Camera",
      status: "ACCEPTED",
    });

    onBeforeCommitHook = async (txId, attempt) => {
      if (txId === 1 && attempt === 1) {
        // Conflicting ACCEPTED swap on item_1 commits mid-flight
        store.set("swaps/swap_other", {
          targetItemId: "item_1",
          offeredItemId: "item_99",
          status: "ACCEPTED",
        });
        bumpVersion("swaps/swap_other");
      }
    };

    const res = await swapAction(
      makeReq("http://localhost:3000/api/swaps/swap_1/action", "POST", {
        action: "CANCEL",
      }),
      { params: Promise.resolve({ swapId: "swap_1" }) }
    );

    expect(conflictRetriesObserved).toBeGreaterThanOrEqual(1);
    expect(res.status).toBe(200);
    expect(store.get("swaps/swap_1")?.status).toBe("CANCELLED");
    // item_1 stays unavailable due to swap_other; item_2 is safely restored
    expect(store.get("items/item_1")?.isAvailable).toBe(false);
    expect(store.get("items/item_2")?.isAvailable).toBe(true);
  });
});
