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
      set: (ref: { __key: string }, data: Record<string, unknown>) => void;
      update: (ref: { __key: string }, data: Record<string, unknown>) => void;
    }) => Promise<T>
  ) => {
    const tx = {
      get: async (ref: { __key: string }) => {
        const val = store.get(ref.__key);
        return { exists: Boolean(val), data: () => val };
      },
      set: (ref: { __key: string }, data: Record<string, unknown>) => {
        store.set(ref.__key, { ...data });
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

  it("completes full two-account Borrow lifecycle: ACCEPT -> dual CONFIRM_HANDOVER -> REQUEST_RETURN -> dual CONFIRM_RETURN", async () => {
    store.set("borrows/b-full", {
      borrowerId: BORROWER.uid,
      lenderId: LENDER.uid,
      itemId: "item-tent",
      itemName: "Camping Tent",
      status: "PENDING",
    });
    store.set("items/item-tent", {
      ownerId: LENDER.uid,
      status: "APPROVED",
      isAvailable: true,
    });

    // 1. Lender accepts
    mockGetServerSession.mockResolvedValue(LENDER);
    const acceptRes = await borrowAction(
      makeJsonReq("http://localhost:3000/api/borrows/b-full/action", { action: "ACCEPT" }),
      { params: Promise.resolve({ borrowId: "b-full" }) }
    );
    expect(acceptRes.status).toBe(200);
    expect(store.get("borrows/b-full")?.status).toBe("APPROVED");
    expect(store.get("items/item-tent")?.isAvailable).toBe(false);

    // 2. Lender confirms handover (stays APPROVED until borrower confirms); duplicate blocked 409
    const ho1 = await borrowAction(
      makeJsonReq("http://localhost:3000/api/borrows/b-full/action", { action: "CONFIRM_HANDOVER" }),
      { params: Promise.resolve({ borrowId: "b-full" }) }
    );
    expect(ho1.status).toBe(200);
    expect(store.get("borrows/b-full")?.status).toBe("APPROVED");

    const hoDup = await borrowAction(
      makeJsonReq("http://localhost:3000/api/borrows/b-full/action", { action: "CONFIRM_HANDOVER" }),
      { params: Promise.resolve({ borrowId: "b-full" }) }
    );
    expect(hoDup.status).toBe(409);

    // 3. Borrower confirms handover -> ACTIVE
    mockGetServerSession.mockResolvedValue(BORROWER);
    const ho2 = await borrowAction(
      makeJsonReq("http://localhost:3000/api/borrows/b-full/action", { action: "CONFIRM_HANDOVER" }),
      { params: Promise.resolve({ borrowId: "b-full" }) }
    );
    expect(ho2.status).toBe(200);
    expect(store.get("borrows/b-full")?.status).toBe("ACTIVE");

    // 4. Cannot cancel once ACTIVE
    const badCancel = await borrowAction(
      makeJsonReq("http://localhost:3000/api/borrows/b-full/action", { action: "CANCEL" }),
      { params: Promise.resolve({ borrowId: "b-full" }) }
    );
    expect(badCancel.status).toBe(400);

    // 5. Borrower requests return -> RETURN_REQUESTED
    const reqRet = await borrowAction(
      makeJsonReq("http://localhost:3000/api/borrows/b-full/action", { action: "REQUEST_RETURN" }),
      { params: Promise.resolve({ borrowId: "b-full" }) }
    );
    expect(reqRet.status).toBe(200);
    expect(store.get("borrows/b-full")?.status).toBe("RETURN_REQUESTED");

    // 6. Borrower confirms return -> RETURN_INITIATED; Lender confirms -> RETURNED & item available again
    const ret1 = await borrowAction(
      makeJsonReq("http://localhost:3000/api/borrows/b-full/action", { action: "CONFIRM_RETURN" }),
      { params: Promise.resolve({ borrowId: "b-full" }) }
    );
    expect(ret1.status).toBe(200);
    expect(store.get("borrows/b-full")?.status).toBe("RETURN_INITIATED");

    mockGetServerSession.mockResolvedValue(LENDER);
    const ret2 = await borrowAction(
      makeJsonReq("http://localhost:3000/api/borrows/b-full/action", { action: "CONFIRM_RETURN" }),
      { params: Promise.resolve({ borrowId: "b-full" }) }
    );
    expect(ret2.status).toBe(200);
    expect(store.get("borrows/b-full")?.status).toBe("RETURNED");
    expect(store.get("items/item-tent")?.isAvailable).toBe(true);
  });

  it("completes two-account Swap handover, blocks duplicate confirm (409), and restores both items on CANCEL", async () => {
    store.set("swaps/s-full", {
      proposerId: BORROWER.uid,
      recipientId: LENDER.uid,
      targetItemId: "item-guitar",
      offeredItemId: "item-keys",
      targetItemName: "Guitar",
      offeredItemName: "Keyboard",
      status: "ACCEPTED",
    });
    store.set("items/item-guitar", { isAvailable: false });
    store.set("items/item-keys", { isAvailable: false });

    // Proposer confirms exchange; duplicate confirm returns 409
    mockGetServerSession.mockResolvedValue(BORROWER);
    const ex1 = await swapAction(
      makeJsonReq("http://localhost:3000/api/swaps/s-full/action", { action: "CONFIRM_EXCHANGE" }),
      { params: Promise.resolve({ swapId: "s-full" }) }
    );
    expect(ex1.status).toBe(200);
    expect(store.get("swaps/s-full")?.status).toBe("ACCEPTED");

    const exDup = await swapAction(
      makeJsonReq("http://localhost:3000/api/swaps/s-full/action", { action: "CONFIRM_EXCHANGE" }),
      { params: Promise.resolve({ swapId: "s-full" }) }
    );
    expect(exDup.status).toBe(409);

    // Recipient confirms exchange -> COMPLETED
    mockGetServerSession.mockResolvedValue(LENDER);
    const ex2 = await swapAction(
      makeJsonReq("http://localhost:3000/api/swaps/s-full/action", { action: "CONFIRM_EXCHANGE" }),
      { params: Promise.resolve({ swapId: "s-full" }) }
    );
    expect(ex2.status).toBe(200);
    expect(store.get("swaps/s-full")?.status).toBe("COMPLETED");

    // Separate accepted swap cancelled -> restores BOTH items to available
    store.set("swaps/s-cancel", {
      proposerId: BORROWER.uid,
      recipientId: LENDER.uid,
      targetItemId: "item-a",
      offeredItemId: "item-b",
      status: "ACCEPTED",
    });
    store.set("items/item-a", { isAvailable: false });
    store.set("items/item-b", { isAvailable: false });

    const cancelRes = await swapAction(
      makeJsonReq("http://localhost:3000/api/swaps/s-cancel/action", { action: "CANCEL" }),
      { params: Promise.resolve({ swapId: "s-cancel" }) }
    );
    expect(cancelRes.status).toBe(200);
    expect(store.get("swaps/s-cancel")?.status).toBe("CANCELLED");
    expect(store.get("items/item-a")?.isAvailable).toBe(true);
    expect(store.get("items/item-b")?.isAvailable).toBe(true);
  });
});
