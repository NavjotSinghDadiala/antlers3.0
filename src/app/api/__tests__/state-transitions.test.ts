import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthenticatedSession } from "@/lib/auth/session";

const mockGetServerSession = vi.fn<() => Promise<AuthenticatedSession | null>>();
const store = new Map<string, Record<string, unknown>>();

const mockDb = {
  collection: (col: string) => ({
    doc: (id: string) => ({
      __key: `${col}/${id}`,
      id,
    }),
  }),
  runTransaction: async <T>(
    fn: (tx: {
      get: (ref: { __key: string }) => Promise<{
        exists: boolean;
        data: () => Record<string, unknown> | undefined;
      }>;
      update: (ref: { __key: string }, data: Record<string, unknown>) => void;
    }) => Promise<T>
  ) => {
    const tx = {
      get: async (ref: { __key: string }) => {
        const val = store.get(ref.__key);
        return { exists: Boolean(val), data: () => val };
      },
      update: (ref: { __key: string }, data: Record<string, unknown>) => {
        const prev = store.get(ref.__key) ?? {};
        store.set(ref.__key, { ...prev, ...data });
      },
    };
    return fn(tx);
  },
};

vi.mock("@/lib/auth/session", () => ({
  getServerSession: () => mockGetServerSession(),
}));

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDb: () => mockDb,
}));

vi.mock("@/lib/integrations/redis", () => ({
  isRedisConfigured: () => false,
  invalidatePublicCache: vi.fn(),
}));

vi.mock("@/lib/notifications/notify.server", () => ({
  createNotification: vi.fn(),
}));

import { POST as borrowAction } from "@/app/api/borrows/[borrowId]/action/route";
import { POST as swapAction } from "@/app/api/swaps/[swapId]/action/route";
import { POST as createSwap } from "@/app/api/swaps/route";

const BORROWER: AuthenticatedSession = {
  uid: "user-borrower",
  email: "borrower@gmail.com",
  displayName: "Borrower",
  photoURL: null,
  emailVerified: true,
  role: "USER",
  isAdmin: false,
};

const LENDER: AuthenticatedSession = {
  uid: "user-lender",
  email: "lender@gmail.com",
  displayName: "Lender",
  photoURL: null,
  emailVerified: true,
  role: "USER",
  isAdmin: false,
};

function makeJsonReq(url: string, body: unknown) {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      host: "localhost:3000",
      origin: "http://localhost:3000",
    },
    body: JSON.stringify(body),
  });
}

describe("Borrowing & Swap transactional state machine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    store.clear();
  });

  it("prevents borrower from accepting their own borrow request (403)", async () => {
    mockGetServerSession.mockResolvedValue(BORROWER);
    store.set("borrows/b1", {
      borrowerId: BORROWER.uid,
      lenderId: LENDER.uid,
      itemId: "item-1",
      itemName: "Camping Tent",
      status: "PENDING",
    });
    store.set("items/item-1", {
      ownerId: LENDER.uid,
      status: "APPROVED",
      isAvailable: true,
    });

    const res = await borrowAction(
      makeJsonReq("http://localhost:3000/api/borrows/b1/action", { action: "ACCEPT" }),
      { params: Promise.resolve({ borrowId: "b1" }) }
    );
    expect(res.status).toBe(403);
    expect(store.get("borrows/b1")?.status).toBe("PENDING");
  });

  it("allows lender to accept a pending borrow and atomically marks item unavailable", async () => {
    mockGetServerSession.mockResolvedValue(LENDER);
    store.set("borrows/b1", {
      borrowerId: BORROWER.uid,
      lenderId: LENDER.uid,
      itemId: "item-1",
      itemName: "Camping Tent",
      status: "PENDING",
    });
    store.set("items/item-1", {
      ownerId: LENDER.uid,
      status: "APPROVED",
      isAvailable: true,
    });

    const res = await borrowAction(
      makeJsonReq("http://localhost:3000/api/borrows/b1/action", { action: "ACCEPT" }),
      { params: Promise.resolve({ borrowId: "b1" }) }
    );
    expect(res.status).toBe(200);
    expect(store.get("borrows/b1")?.status).toBe("APPROVED");
    expect(store.get("items/item-1")?.isAvailable).toBe(false);
  });

  it("blocks proposing to swap an item with itself (400)", async () => {
    mockGetServerSession.mockResolvedValue(BORROWER);
    const res = await createSwap(
      makeJsonReq("http://localhost:3000/api/swaps", {
        targetItemId: "item-same",
        offeredItemId: "item-same",
      })
    );
    expect(res.status).toBe(400);
  });

  it("prevents proposer from accepting their own swap proposal (403)", async () => {
    mockGetServerSession.mockResolvedValue(BORROWER);
    store.set("swaps/s1", {
      proposerId: BORROWER.uid,
      recipientId: LENDER.uid,
      targetItemId: "item-target",
      offeredItemId: "item-offered",
      status: "PENDING",
    });
    store.set("items/item-target", { isAvailable: true });
    store.set("items/item-offered", { isAvailable: true });

    const res = await swapAction(
      makeJsonReq("http://localhost:3000/api/swaps/s1/action", { action: "ACCEPT" }),
      { params: Promise.resolve({ swapId: "s1" }) }
    );
    expect(res.status).toBe(403);
    expect(store.get("swaps/s1")?.status).toBe("PENDING");
  });

  it("allows recipient to accept a pending swap and atomically reserves both items", async () => {
    mockGetServerSession.mockResolvedValue(LENDER);
    store.set("swaps/s1", {
      proposerId: BORROWER.uid,
      recipientId: LENDER.uid,
      targetItemId: "item-target",
      offeredItemId: "item-offered",
      targetItemName: "Guitar",
      offeredItemName: "Keyboard",
      status: "PENDING",
    });
    store.set("items/item-target", { isAvailable: true });
    store.set("items/item-offered", { isAvailable: true });

    const res = await swapAction(
      makeJsonReq("http://localhost:3000/api/swaps/s1/action", { action: "ACCEPT" }),
      { params: Promise.resolve({ swapId: "s1" }) }
    );
    expect(res.status).toBe(200);
    expect(store.get("swaps/s1")?.status).toBe("ACCEPTED");
    expect(store.get("items/item-target")?.isAvailable).toBe(false);
    expect(store.get("items/item-offered")?.isAvailable).toBe(false);
  });
});
