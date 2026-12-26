import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthenticatedSession } from "@/lib/auth/session";

const mockGetServerSession = vi.fn<() => Promise<AuthenticatedSession | null>>();
const store = new Map<string, Record<string, unknown>>();
const subStores = new Map<string, Map<string, Record<string, unknown>>>();

function getSubMap(parentKey: string, subCol: string) {
  const k = `${parentKey}/${subCol}`;
  if (!subStores.has(k)) subStores.set(k, new Map());
  return subStores.get(k)!;
}

const mockDb = {
  collection: (col: string) => ({
    doc: (id?: string) => {
      const docId = id || `auto-${Date.now()}`;
      const key = `${col}/${docId}`;
      return {
        __key: key,
        id: docId,
        get: async () => {
          const val = store.get(key);
          return { exists: Boolean(val), id: docId, data: () => val };
        },
        set: async (data: Record<string, unknown>) => {
          store.set(key, data);
        },
        update: async (data: Record<string, unknown>) => {
          const prev = store.get(key) ?? {};
          store.set(key, { ...prev, ...data });
        },
        collection: (subCol: string) => ({
          doc: (subId: string) => {
            const subKey = `${key}/${subCol}/${subId}`;
            return {
              __key: subKey,
              __parentKey: key,
              __subCol: subCol,
              id: subId,
            };
          },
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
  }),
  runTransaction: async <T>(
    fn: (tx: {
      get: (ref: { __key: string; __parentKey?: string; __subCol?: string; id: string }) => Promise<{
        exists: boolean;
        data: () => Record<string, unknown> | undefined;
      }>;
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
    const tx = {
      get: async (ref: { __key: string; __parentKey?: string; __subCol?: string; id: string }) => {
        const val = ref.__parentKey
          ? getSubMap(ref.__parentKey, ref.__subCol!).get(ref.id)
          : store.get(ref.__key);
        return { exists: Boolean(val), data: () => val };
      },
      set: (
        ref: { __key: string; __parentKey?: string; __subCol?: string; id: string },
        data: Record<string, unknown>
      ) => {
        if (ref.__parentKey) {
          getSubMap(ref.__parentKey, ref.__subCol!).set(ref.id, data);
        } else {
          store.set(ref.__key, data);
        }
      },
      update: (
        ref: { __key: string; __parentKey?: string; __subCol?: string; id: string },
        data: Record<string, unknown>
      ) => {
        const prev = store.get(ref.__key) ?? {};
        store.set(ref.__key, { ...prev, ...data });
      },
      delete: (ref: { __key: string; __parentKey?: string; __subCol?: string; id: string }) => {
        if (ref.__parentKey) {
          getSubMap(ref.__parentKey, ref.__subCol!).delete(ref.id);
        } else {
          store.delete(ref.__key);
        }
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

import { GET as adminGetParticipants } from "@/app/api/admin/swap-events/[eventId]/registrations/route";
import { PATCH as adminUpdateEvent } from "@/app/api/admin/swap-events/[eventId]/route";
import {
  DELETE as unregisterEvent,
  POST as registerEvent,
} from "@/app/api/swap-events/[eventId]/register/route";

const ADMIN: AuthenticatedSession = {
  uid: "admin-1",
  email: "antlers.sharing@gmail.com",
  displayName: "Admin",
  photoURL: null,
  emailVerified: true,
  role: "ADMIN",
  isAdmin: true,
};

const USER_1: AuthenticatedSession = {
  uid: "user-1",
  email: "u1@gmail.com",
  displayName: "User One",
  photoURL: null,
  emailVerified: true,
  role: "USER",
  isAdmin: false,
};

const USER_2: AuthenticatedSession = {
  uid: "user-2",
  email: "u2@gmail.com",
  displayName: "User Two",
  photoURL: null,
  emailVerified: true,
  role: "USER",
  isAdmin: false,
};

function makeReq(url: string, method: string, body?: unknown) {
  return new Request(url, {
    method,
    headers: {
      "content-type": "application/json",
      host: "localhost:3000",
      origin: "http://localhost:3000",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

describe("Stage 13 Swap Event full lifecycle, capacity, deadline, and admin RBAC", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    store.clear();
    subStores.clear();
  });

  it("enforces registration, duplicate guard (409), capacity overflow (409), admin participant list, cancellation capacity restore, and completion", async () => {
    store.set("swapEvents/ev-1", {
      name: "Sunday Swap",
      status: "REGISTRATION_OPEN",
      maxParticipants: 1,
      approvedParticipantCount: 0,
      registrationDeadline: "2099-12-31",
    });

    // 1. User 1 registers -> 201, count = 1
    mockGetServerSession.mockResolvedValue(USER_1);
    const r1 = await registerEvent(
      makeReq("http://localhost:3000/api/swap-events/ev-1/register", "POST"),
      { params: Promise.resolve({ eventId: "ev-1" }) }
    );
    expect(r1.status).toBe(201);
    expect(store.get("swapEvents/ev-1")?.approvedParticipantCount).toBe(1);

    // 2. Duplicate registration by User 1 -> 409
    const rDup = await registerEvent(
      makeReq("http://localhost:3000/api/swap-events/ev-1/register", "POST"),
      { params: Promise.resolve({ eventId: "ev-1" }) }
    );
    expect(rDup.status).toBe(409);

    // 3. Capacity overflow by User 2 -> 409 EVENT_FULL
    mockGetServerSession.mockResolvedValue(USER_2);
    const rFull = await registerEvent(
      makeReq("http://localhost:3000/api/swap-events/ev-1/register", "POST"),
      { params: Promise.resolve({ eventId: "ev-1" }) }
    );
    expect(rFull.status).toBe(409);

    // 4. Normal user blocked from admin participant list -> 403
    const rForbid = await adminGetParticipants(
      makeReq("http://localhost:3000/api/admin/swap-events/ev-1/registrations", "GET"),
      { params: Promise.resolve({ eventId: "ev-1" }) }
    );
    expect(rForbid.status).toBe(403);

    // 5. Admin reads registered participants -> 200 with User 1
    mockGetServerSession.mockResolvedValue(ADMIN);
    const rList = await adminGetParticipants(
      makeReq("http://localhost:3000/api/admin/swap-events/ev-1/registrations", "GET"),
      { params: Promise.resolve({ eventId: "ev-1" }) }
    );
    expect(rList.status).toBe(200);
    const listBody = (await rList.json()) as { data: { participants: Array<{ uid: string }> } };
    expect(listBody.data.participants).toHaveLength(1);
    expect(listBody.data.participants[0].uid).toBe(USER_1.uid);

    // 6. User 1 cancels -> 200, capacity restored to 0
    mockGetServerSession.mockResolvedValue(USER_1);
    const rCancel = await unregisterEvent(
      makeReq("http://localhost:3000/api/swap-events/ev-1/register", "DELETE"),
      { params: Promise.resolve({ eventId: "ev-1" }) }
    );
    expect(rCancel.status).toBe(200);
    expect(store.get("swapEvents/ev-1")?.approvedParticipantCount).toBe(0);

    // 7. Admin marks event COMPLETED -> 200
    mockGetServerSession.mockResolvedValue(ADMIN);
    const rDone = await adminUpdateEvent(
      makeReq("http://localhost:3000/api/admin/swap-events/ev-1", "PATCH", {
        status: "COMPLETED",
      }),
      { params: Promise.resolve({ eventId: "ev-1" }) }
    );
    expect(rDone.status).toBe(200);
    expect(store.get("swapEvents/ev-1")?.status).toBe("COMPLETED");
  });

  it("blocks registration after the event registrationDeadline has passed (400)", async () => {
    store.set("swapEvents/ev-past", {
      name: "Expired Swap",
      status: "REGISTRATION_OPEN",
      maxParticipants: 20,
      approvedParticipantCount: 0,
      registrationDeadline: "2020-01-01",
    });

    mockGetServerSession.mockResolvedValue(USER_1);
    const res = await registerEvent(
      makeReq("http://localhost:3000/api/swap-events/ev-past/register", "POST"),
      { params: Promise.resolve({ eventId: "ev-past" }) }
    );
    expect(res.status).toBe(400);
  });
});
