import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthenticatedSession } from "@/lib/auth/session";

const mockGetServerSession = vi.fn<() => Promise<AuthenticatedSession | null>>();
const mockDocGet = vi.fn();
const mockDocUpdate = vi.fn();
const mockDocDelete = vi.fn();
const mockCollectionGet = vi.fn();

const mockDb = {
  collection: vi.fn((colName: string) => ({
    doc: vi.fn((docId: string) => ({
      __colName: colName,
      __docId: docId,
      get: () => mockDocGet(colName, docId),
      update: (data: unknown) => mockDocUpdate(colName, docId, data),
      delete: () => mockDocDelete(colName, docId),
      collection: vi.fn((subCol: string) => ({
        orderBy: vi.fn(() => ({
          limit: vi.fn(() => ({
            get: () => mockCollectionGet(colName, docId, subCol),
          })),
        })),
        add: vi.fn(),
      })),
    })),
    where: vi.fn(() => ({
      where: vi.fn(() => ({
        limit: vi.fn(() => ({
          __isQuery: true,
          get: () => Promise.resolve({ docs: [], empty: true, size: 0 }),
        })),
      })),
      limit: vi.fn(() => ({
        __isQuery: true,
        get: () => Promise.resolve({ docs: [], empty: true, size: 0 }),
      })),
    })),
  })),
  runTransaction: vi.fn(
    async <T>(
      fn: (tx: {
        get: (target: {
          __isQuery?: boolean;
          __colName?: string;
          __docId?: string;
          get?: () => Promise<unknown>;
        }) => Promise<unknown>;
        set: (ref: unknown, data: unknown) => void;
        update: (ref: { __colName: string; __docId: string }, data: unknown) => void;
        delete: (ref: { __colName: string; __docId: string }) => void;
      }) => Promise<T>
    ) => {
      const tx = {
        get: async (target: {
          __isQuery?: boolean;
          __colName?: string;
          __docId?: string;
          get?: () => Promise<unknown>;
        }) => {
          if (target.__isQuery && target.get) return target.get();
          return mockDocGet(target.__colName, target.__docId);
        },
        set: vi.fn(),
        update: (ref: { __colName: string; __docId: string }, data: unknown) =>
          mockDocUpdate(ref.__colName, ref.__docId, data),
        delete: (ref: { __colName: string; __docId: string }) =>
          mockDocDelete(ref.__colName, ref.__docId),
      };
      return fn(tx);
    }
  ),
  batch: vi.fn(() => ({
    update: vi.fn(),
    commit: vi.fn(),
  })),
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

vi.mock("@/lib/integrations/cloudinary", () => ({
  deleteCloudinaryAsset: vi.fn(),
  isTrustedCloudinaryUrl: () => true,
}));

import { POST as adminCreateSwapEvent } from "@/app/api/admin/swap-events/route";
import { POST as adminModerateItem } from "@/app/api/admin/items/[itemId]/moderate/route";
import { POST as adminUpdateUserStatus } from "@/app/api/admin/users/[uid]/status/route";
import { DELETE as deleteItem, PATCH as patchItem } from "@/app/api/items/[itemId]/route";
import { GET as getBorrowMessages, POST as postBorrowMessage } from "@/app/api/borrows/[borrowId]/messages/route";
import { GET as getSwapMessages, POST as postSwapMessage } from "@/app/api/swaps/[swapId]/messages/route";
import { PATCH as patchNotification } from "@/app/api/notifications/route";

const USER_A: AuthenticatedSession = {
  uid: "user-a",
  email: "alice@gmail.com",
  displayName: "Alice",
  photoURL: null,
  emailVerified: true,
  role: "USER",
  isAdmin: false,
};

const USER_B: AuthenticatedSession = {
  uid: "user-b",
  email: "bob@gmail.com",
  displayName: "Bob",
  photoURL: null,
  emailVerified: true,
  role: "USER",
  isAdmin: false,
};

const USER_C: AuthenticatedSession = {
  uid: "user-c",
  email: "charlie@gmail.com",
  displayName: "Charlie",
  photoURL: null,
  emailVerified: true,
  role: "USER",
  isAdmin: false,
};

function makeJsonReq(url: string, method: string, body: unknown) {
  return new Request(url, {
    method,
    headers: {
      "content-type": "application/json",
      host: "localhost:3000",
      origin: "http://localhost:3000",
    },
    body: JSON.stringify(body),
  });
}

describe("Authenticated multi-account security verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks a normal authenticated user from all admin APIs (403)", async () => {
    mockGetServerSession.mockResolvedValue(USER_A);

    const r1 = await adminCreateSwapEvent(
      makeJsonReq("http://localhost:3000/api/admin/swap-events", "POST", {
        name: "Unauthorized Event",
        description: "Should be blocked",
        swapDay: "2027-05-01",
      })
    );
    expect(r1.status).toBe(403);

    const r2 = await adminModerateItem(
      makeJsonReq("http://localhost:3000/api/admin/items/item-1/moderate", "POST", {
        decision: "APPROVE",
      }),
      { params: Promise.resolve({ itemId: "item-1" }) }
    );
    expect(r2.status).toBe(403);

    const r3 = await adminUpdateUserStatus(
      makeJsonReq("http://localhost:3000/api/admin/users/user-b/status", "POST", {
        status: "SUSPENDED",
      }),
      { params: Promise.resolve({ uid: "user-b" }) }
    );
    expect(r3.status).toBe(403);
  });

  it("blocks non-owners from editing or deleting another user's listing (403)", async () => {
    mockGetServerSession.mockResolvedValue(USER_B);
    mockDocGet.mockResolvedValue({
      exists: true,
      data: () => ({
        ownerId: USER_A.uid,
        name: "Alice's Camera",
        status: "APPROVED",
      }),
    });

    const patchRes = await patchItem(
      makeJsonReq("http://localhost:3000/api/items/item-1", "PATCH", {
        name: "Hijacked Title",
      }),
      { params: Promise.resolve({ itemId: "item-1" }) }
    );
    expect(patchRes.status).toBe(403);
    expect(mockDocUpdate).not.toHaveBeenCalled();

    const delRes = await deleteItem(
      new Request("http://localhost:3000/api/items/item-1", {
        method: "DELETE",
        headers: { host: "localhost:3000", origin: "http://localhost:3000" },
      }),
      { params: Promise.resolve({ itemId: "item-1" }) }
    );
    expect(delRes.status).toBe(403);
    expect(mockDocDelete).not.toHaveBeenCalled();
  });

  it("blocks unrelated users from reading or posting in a borrow conversation (403)", async () => {
    mockGetServerSession.mockResolvedValue(USER_C);
    mockDocGet.mockResolvedValue({
      exists: true,
      data: () => ({
        borrowerId: USER_A.uid,
        lenderId: USER_B.uid,
        status: "APPROVED",
      }),
    });

    const getRes = await getBorrowMessages(
      new Request("http://localhost:3000/api/borrows/borrow-1/messages"),
      { params: Promise.resolve({ borrowId: "borrow-1" }) }
    );
    expect(getRes.status).toBe(403);

    const postRes = await postBorrowMessage(
      makeJsonReq("http://localhost:3000/api/borrows/borrow-1/messages", "POST", {
        text: "Sneaking into private chat",
      }),
      { params: Promise.resolve({ borrowId: "borrow-1" }) }
    );
    expect(postRes.status).toBe(403);
  });

  it("blocks unrelated users from reading or posting in a swap conversation (403)", async () => {
    mockGetServerSession.mockResolvedValue(USER_C);
    mockDocGet.mockResolvedValue({
      exists: true,
      data: () => ({
        proposerId: USER_A.uid,
        recipientId: USER_B.uid,
        status: "PENDING",
      }),
    });

    const getRes = await getSwapMessages(
      new Request("http://localhost:3000/api/swaps/swap-1/messages"),
      { params: Promise.resolve({ swapId: "swap-1" }) }
    );
    expect(getRes.status).toBe(403);

    const postRes = await postSwapMessage(
      makeJsonReq("http://localhost:3000/api/swaps/swap-1/messages", "POST", {
        text: "Sneaking into swap thread",
      }),
      { params: Promise.resolve({ swapId: "swap-1" }) }
    );
    expect(postRes.status).toBe(403);
  });

  it("blocks a user from marking another user's notification as read (403)", async () => {
    mockGetServerSession.mockResolvedValue(USER_B);
    mockDocGet.mockResolvedValue({
      exists: true,
      data: () => ({
        userId: USER_A.uid,
        title: "Private Notification",
        isRead: false,
      }),
    });

    const res = await patchNotification(
      makeJsonReq("http://localhost:3000/api/notifications", "PATCH", {
        id: "notif-1234",
      })
    );
    expect(res.status).toBe(403);
    expect(mockDocUpdate).not.toHaveBeenCalled();
  });
});
