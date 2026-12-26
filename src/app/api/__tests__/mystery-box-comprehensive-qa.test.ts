import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthenticatedSession } from "@/lib/auth/session";

const mockGetServerSession = vi.fn<() => Promise<AuthenticatedSession | null>>();
const mockUploadImageBuffer = vi.fn<
  (params: { buffer: Buffer; mimeType: string; folder?: string }) => Promise<{
    secureUrl: string;
    publicId: string;
  }>
>();
const mockCreateNotification = vi.fn(async () => {});

const store = new Map<string, Record<string, unknown>>();
let autoIdCounter = 0;
let txQueue: Promise<unknown> = Promise.resolve();

function makeQuery(
  col: string,
  filters: Array<{ field: string; op: string; value: unknown }> = []
) {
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
  createNotification: (...args: unknown[]) =>
    mockCreateNotification(...(args as [])),
}));
vi.mock("@/lib/integrations/cloudinary", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/integrations/cloudinary")>();
  return {
    ...actual,
    deleteCloudinaryAsset: vi.fn(async () => {}),
    isTrustedCloudinaryUrl: (url: string) =>
      url.startsWith("https://res.cloudinary.com/dozs9nea8/image/upload/"),
    uploadImageBuffer: (params: { buffer: Buffer; mimeType: string; folder?: string }) =>
      mockUploadImageBuffer(params),
  };
});

const ADMIN_SESSION: AuthenticatedSession = {
  uid: "admin_host_1",
  email: "dadialanavjotsingh@gmail.com",
  emailVerified: true,
  displayName: "Admin Host",
  photoURL: null,
  role: "ADMIN",
  isAdmin: true,
};

function makeMember(idx: number, verified = true): AuthenticatedSession {
  return {
    uid: `secret_uid_${idx}`,
    email: `member${idx}@antlers.test`,
    emailVerified: verified,
    displayName: `Community Member ${idx}`,
    photoURL: null,
    role: "USER",
    isAdmin: false,
  };
}

function req(
  url: string,
  method: string,
  body?: unknown,
  extraHeaders: Record<string, string> = {}
) {
  return new Request(url, {
    method,
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      host: "localhost:3000",
      ...extraHeaders,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

describe("Mystery Box Comprehensive QA — Security, Negative Cases, Concurrency & Multi-Account E2E", () => {
  beforeEach(() => {
    store.clear();
    autoIdCounter = 0;
    mockGetServerSession.mockReset();
    mockUploadImageBuffer.mockReset();
    mockCreateNotification.mockClear();
  });

  it("MB-SECURITY-001..006: enforces auth, email verification, CSRF/Origin, spoofed admin headers, malformed JSON, and untrusted URLs", async () => {
    const { POST: createRound } = await import("@/app/api/admin/mystery-box/rounds/route");
    const { POST: joinRound } = await import("@/app/api/mystery-box/rounds/[roundId]/join/route");
    const { POST: contribute } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/contribute/route"
    );
    const { GET: adminDetails } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/details/route"
    );

    // 1. Unauthenticated -> 401
    mockGetServerSession.mockResolvedValue(null);
    expect(
      (
        await joinRound(req("http://localhost:3000/api/mystery-box/rounds/r1/join", "POST"), {
          params: Promise.resolve({ roundId: "r1" }),
        })
      ).status
    ).toBe(401);

    // 2. Unverified Google account -> 403
    mockGetServerSession.mockResolvedValue(makeMember(1, false));
    expect(
      (
        await joinRound(req("http://localhost:3000/api/mystery-box/rounds/r1/join", "POST"), {
          params: Promise.resolve({ roundId: "r1" }),
        })
      ).status
    ).toBe(403);

    // 3. Spoofed admin headers by normal user -> 403
    mockGetServerSession.mockResolvedValue(makeMember(1, true));
    const spoofedRes = await adminDetails(
      new Request("http://localhost:3000/api/admin/mystery-box/rounds/r1/details", {
        headers: { "x-admin": "true", "x-user-role": "ADMIN" },
      }),
      { params: Promise.resolve({ roundId: "r1" }) }
    );
    expect(spoofedRes.status).toBe(403);

    // 4. Cross-origin CSRF attack -> 403
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    const csrfRes = await createRound(
      req(
        "http://localhost:3000/api/admin/mystery-box/rounds",
        "POST",
        { title: "CSRF Round" },
        { origin: "https://evil-attacker.example" }
      )
    );
    expect(csrfRes.status).toBe(403);

    // 5. Malformed JSON -> 400
    const badJsonRes = await createRound(
      new Request("http://localhost:3000/api/admin/mystery-box/rounds", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: "{broken-json",
      })
    );
    expect(badJsonRes.status).toBe(400);

    // 6. Untrusted external image URL -> 400
    mockGetServerSession.mockResolvedValue(makeMember(1, true));
    const untrustedImg = await contribute(
      req("http://localhost:3000/api/mystery-box/rounds/r1/contribute", "POST", {
        itemName: "External URL Attack",
        description: "Attempting to inject an untrusted third-party image URL.",
        category: "books",
        condition: "Good",
        images: [{ secureUrl: "https://evil.example/xss.png", publicId: "evil/1" }],
      }),
      { params: Promise.resolve({ roundId: "r1" }) }
    );
    expect(untrustedImg.status).toBe(400);
  });

  it("MB-PRIVACY-001: Mystery Box photo uploads must NOT embed contributor UID in Cloudinary folder/URL", async () => {
    const { POST: uploadImage } = await import("@/app/api/uploads/item-image/route");
    mockGetServerSession.mockResolvedValue(makeMember(7, true));

    let capturedFolder = "";
    mockUploadImageBuffer.mockImplementation(async (params) => {
      capturedFolder = params.folder ?? "";
      return {
        secureUrl: `https://res.cloudinary.com/dozs9nea8/image/upload/v1/${capturedFolder}/opaque123.jpg`,
        publicId: `${capturedFolder}/opaque123`,
      };
    });

    const fd = new FormData();
    // Minimal JPEG magic bytes
    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    fd.append("file", new File([jpegBytes], "gift.jpg", { type: "image/jpeg" }));
    fd.append("scope", "mystery-box");

    const res = await uploadImage(
      new Request("http://localhost:3000/api/uploads/item-image", {
        method: "POST",
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
        body: fd,
      })
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as { data: { secureUrl: string; publicId: string } };
    expect(capturedFolder).not.toContain("secret_uid_7");
    expect(json.data.secureUrl).not.toContain("secret_uid_7");
    expect(json.data.publicId).not.toContain("secret_uid_7");
  });

  it("MB-ROUND-001..006: rejects invalid round payloads and hides DRAFT rounds from public loaders", async () => {
    const { POST: createRound } = await import("@/app/api/admin/mystery-box/rounds/route");
    const { getMysteryBoxRoundById, getPublicMysteryBoxRounds } = await import(
      "@/lib/mystery-box/rounds.server"
    );

    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);

    // Invalid payloads: empty title, zero capacity, >240 capacity
    expect(
      (
        await createRound(
          req("http://localhost:3000/api/admin/mystery-box/rounds", "POST", {
            title: "",
            description: "Valid description here",
            registrationClosesAt: "2099-05-01",
            contributionDeadline: "2099-05-05",
            meetupDate: "2099-05-10",
            meetupLocation: "Hall",
          })
        )
      ).status
    ).toBe(422);

    expect(
      (
        await createRound(
          req("http://localhost:3000/api/admin/mystery-box/rounds", "POST", {
            title: "Over-Cap Round",
            description: "Exceeds Firestore 240 atomic transaction limit.",
            registrationClosesAt: "2099-05-01",
            contributionDeadline: "2099-05-05",
            meetupDate: "2099-05-10",
            meetupLocation: "Hall",
            maxParticipants: 300,
          })
        )
      ).status
    ).toBe(422);

    // Create a DRAFT round -> must remain invisible to public loaders
    const draftRes = await createRound(
      req("http://localhost:3000/api/admin/mystery-box/rounds", "POST", {
        title: "Secret Draft Round",
        description: "Must never appear on public Mystery Box landing page.",
        status: "DRAFT",
        registrationClosesAt: "2099-05-01",
        contributionDeadline: "2099-05-05",
        meetupDate: "2099-05-10",
        meetupLocation: "Hall",
        maxParticipants: 20,
      })
    );
    expect(draftRes.status).toBe(201);
    const draftId = ((await draftRes.json()) as { data: { id: string } }).data.id;

    expect(await getMysteryBoxRoundById(draftId, false)).toBeNull();
    expect(await getMysteryBoxRoundById(draftId, true)).not.toBeNull();
    const publicList = await getPublicMysteryBoxRounds();
    expect(publicList.some((r) => r.id === draftId)).toBe(false);
  });

  it("MB-CONC-001..005: handles parallel capacity race, parallel duplicate contribution, parallel collect/distribute/confirm races", async () => {
    const { POST: createRound } = await import("@/app/api/admin/mystery-box/rounds/route");
    const { POST: joinRound } = await import("@/app/api/mystery-box/rounds/[roundId]/join/route");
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
    const rRes = await createRound(
      req("http://localhost:3000/api/admin/mystery-box/rounds", "POST", {
        title: "Concurrency Capacity Round",
        description: "Max 2 participants to test parallel last-slot contention.",
        status: "REGISTRATION_OPEN",
        registrationClosesAt: "2099-05-01T18:00:00Z",
        contributionDeadline: "2099-05-05T18:00:00Z",
        meetupDate: "2099-05-10",
        meetupLocation: "Pavilion",
        maxParticipants: 2,
      })
    );
    const roundId = ((await rRes.json()) as { data: { id: string } }).data.id;

    // Member 1 takes slot 1
    mockGetServerSession.mockResolvedValue(makeMember(1));
    expect(
      (
        await joinRound(req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/join`, "POST"), {
          params: Promise.resolve({ roundId }),
        })
      ).status
    ).toBe(201);

    // Members 2 & 3 race for the single remaining slot -> exactly one 201 and one 409 ROUND_FULL
    mockGetServerSession
      .mockResolvedValueOnce(makeMember(2))
      .mockResolvedValueOnce(makeMember(3));
    const [j2, j3] = await Promise.all([
      joinRound(req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/join`, "POST"), {
        params: Promise.resolve({ roundId }),
      }),
      joinRound(req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/join`, "POST"), {
        params: Promise.resolve({ roundId }),
      }),
    ]);
    expect([j2.status, j3.status].sort()).toEqual([201, 409]);
    expect(store.get(`mysteryBoxRounds/${roundId}`)?.participantCount).toBe(2);

    // Member 1 submits two parallel contribution requests -> one 201, one 409
    mockGetServerSession.mockResolvedValue(makeMember(1));
    const contribPayload = {
      itemName: "Concurrent Gift 1",
      description: "Testing duplicate parallel submission protection.",
      category: "books",
      condition: "Like New",
      images: [
        {
          secureUrl: "https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/mystery-box/g1.jpg",
          publicId: "antlers3/mystery-box/g1",
        },
      ],
      // Forged fields must be ignored by Zod
      status: "APPROVED",
      contributorUid: "admin_host_1",
    };
    const [cA, cB] = await Promise.all([
      contribute(
        req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`, "POST", contribPayload),
        { params: Promise.resolve({ roundId }) }
      ),
      contribute(
        req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`, "POST", contribPayload),
        { params: Promise.resolve({ roundId }) }
      ),
    ]);
    expect([cA.status, cB.status].sort()).toEqual([201, 409]);
    // Verify forged status: "APPROVED" was ignored -> must be PENDING
    expect(store.get(`mysteryBoxContributions/${roundId}_secret_uid_1`)?.status).toBe("PENDING");

    // Winner of slot 2 submits contribution
    const slot2Uid = j2.status === 201 ? 2 : 3;
    mockGetServerSession.mockResolvedValue(makeMember(slot2Uid));
    expect(
      (
        await contribute(
          req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`, "POST", {
            itemName: "Slot 2 Gift",
            description: "Valid mystery gift for second participant.",
            category: "home_essentials",
            condition: "Good",
            images: [
              {
                secureUrl:
                  "https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/mystery-box/g2.jpg",
                publicId: "antlers3/mystery-box/g2",
              },
            ],
          }),
          { params: Promise.resolve({ roundId }) }
        )
      ).status
    ).toBe(201);

    // Approve both & allocate
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    for (const uid of [`secret_uid_1`, `secret_uid_${slot2Uid}`]) {
      await moderate(
        req(
          `http://localhost:3000/api/admin/mystery-box/contributions/${roundId}_${uid}/moderate`,
          "POST",
          { decision: "APPROVE" }
        ),
        { params: Promise.resolve({ contributionId: `${roundId}_${uid}` }) }
      );
    }
    expect(
      (
        await allocate(
          req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/allocate`, "POST"),
          { params: Promise.resolve({ roundId }) }
        )
      ).status
    ).toBe(200);

    // Parallel COLLECT_ITEM -> one 200, one 409
    const exId = `${roundId}_secret_uid_1`;
    const [col1, col2] = await Promise.all([
      meetup(
        req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
          action: "COLLECT_ITEM",
          exchangeId: exId,
        }),
        { params: Promise.resolve({ roundId }) }
      ),
      meetup(
        req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
          action: "COLLECT_ITEM",
          exchangeId: exId,
        }),
        { params: Promise.resolve({ roundId }) }
      ),
    ]);
    expect([col1.status, col2.status].sort()).toEqual([200, 409]);

    // Parallel DISTRIBUTE_ITEM -> one 200, one 400
    const [d1, d2] = await Promise.all([
      meetup(
        req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
          action: "DISTRIBUTE_ITEM",
          exchangeId: exId,
        }),
        { params: Promise.resolve({ roundId }) }
      ),
      meetup(
        req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
          action: "DISTRIBUTE_ITEM",
          exchangeId: exId,
        }),
        { params: Promise.resolve({ roundId }) }
      ),
    ]);
    expect([d1.status, d2.status].sort()).toEqual([200, 400]);

    // Parallel confirm-receipt -> one 200, one 409
    mockGetServerSession.mockResolvedValue(makeMember(1));
    const [cf1, cf2] = await Promise.all([
      confirmReceipt(
        req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/confirm-receipt`, "POST"),
        { params: Promise.resolve({ roundId }) }
      ),
      confirmReceipt(
        req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/confirm-receipt`, "POST"),
        { params: Promise.resolve({ roundId }) }
      ),
    ]);
    expect([cf1.status, cf2.status].sort()).toEqual([200, 409]);
  });

  it("MB-E2E-FULL-001: complete 4-account workflow (1 Admin + 3 Members) verifies every participant, contribution, privacy boundary, and completion state", async () => {
    const { POST: createRound } = await import("@/app/api/admin/mystery-box/rounds/route");
    const { PATCH: updateRound } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/route"
    );
    const { POST: joinRound } = await import("@/app/api/mystery-box/rounds/[roundId]/join/route");
    const { POST: contribute } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/contribute/route"
    );
    const { POST: moderate } = await import(
      "@/app/api/admin/mystery-box/contributions/[contributionId]/moderate/route"
    );
    const { POST: allocate } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/allocate/route"
    );
    const { GET: reveal } = await import("@/app/api/mystery-box/rounds/[roundId]/reveal/route");
    const { POST: meetup } = await import(
      "@/app/api/admin/mystery-box/rounds/[roundId]/meetup/route"
    );
    const { POST: confirmReceipt } = await import(
      "@/app/api/mystery-box/rounds/[roundId]/confirm-receipt/route"
    );

    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    const createRes = await createRound(
      req("http://localhost:3000/api/admin/mystery-box/rounds", "POST", {
        title: "Full 4-Account QA Edition",
        description: "Complete 1 Admin + 3 Member end-to-end verification.",
        status: "REGISTRATION_OPEN",
        registrationClosesAt: "2099-06-01T18:00:00Z",
        contributionDeadline: "2099-06-05T18:00:00Z",
        meetupDate: "Sunday, 12 June · 4:00 PM",
        meetupLocation: "Antlers Courtyard",
        maxParticipants: 20,
      })
    );
    const roundId = ((await createRes.json()) as { data: { id: string } }).data.id;

    // All 3 members join & contribute
    for (const idx of [1, 2, 3]) {
      mockGetServerSession.mockResolvedValue(makeMember(idx));
      expect(
        (
          await joinRound(req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/join`, "POST"), {
            params: Promise.resolve({ roundId }),
          })
        ).status
      ).toBe(201);
      expect(
        (
          await contribute(
            req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/contribute`, "POST", {
              itemName: `Unique Gift #${idx}`,
              description: `Handpicked thoughtful mystery gift number ${idx}.`,
              category: "books",
              condition: "Like New",
              images: [
                {
                  secureUrl: `https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/mystery-box/item_${idx}.jpg`,
                  publicId: `antlers3/mystery-box/item_${idx}`,
                },
              ],
            }),
            { params: Promise.resolve({ roundId }) }
          )
        ).status
      ).toBe(201);
    }

    // Admin approves all 3 & locks allocation
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    for (const idx of [1, 2, 3]) {
      expect(
        (
          await moderate(
            req(
              `http://localhost:3000/api/admin/mystery-box/contributions/${roundId}_secret_uid_${idx}/moderate`,
              "POST",
              { decision: "APPROVE" }
            ),
            { params: Promise.resolve({ contributionId: `${roundId}_secret_uid_${idx}` }) }
          )
        ).status
      ).toBe(200);
    }
    expect(
      (
        await allocate(
          req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/allocate`, "POST"),
          { params: Promise.resolve({ roundId }) }
        )
      ).status
    ).toBe(200);

    // Every recipient views anonymous reveal: distinct items, zero self-assignment, ZERO contributor info in serialized JSON
    const seenItems = new Set<string>();
    for (const idx of [1, 2, 3]) {
      mockGetServerSession.mockResolvedValue(makeMember(idx));
      const revRes = await reveal(
        new Request(`http://localhost:3000/api/mystery-box/rounds/${roundId}/reveal`),
        { params: Promise.resolve({ roundId }) }
      );
      expect(revRes.status).toBe(200);
      const rawText = await revRes.text();
      // Raw JSON must NOT contain any contributor UID, email, or "Community Member" name
      expect(rawText).not.toContain("secret_uid_");
      expect(rawText).not.toContain("@antlers.test");
      expect(rawText).not.toContain("Community Member");

      const parsed = JSON.parse(rawText) as {
        data: { itemName: string; contributorRevealed: boolean };
      };
      expect(parsed.data.itemName).not.toBe(`Unique Gift #${idx}`);
      expect(parsed.data.contributorRevealed).toBe(false);
      seenItems.add(parsed.data.itemName);
    }
    expect(seenItems.size).toBe(3);

    // Admin starts meetup, checks in, collects, and distributes all 3
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    expect(
      (
        await updateRound(
          req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}`, "PATCH", {
            status: "MEETUP_ACTIVE",
          }),
          { params: Promise.resolve({ roundId }) }
        )
      ).status
    ).toBe(200);

    for (const idx of [1, 2, 3]) {
      const uid = `secret_uid_${idx}`;
      const exId = `${roundId}_${uid}`;
      expect(
        (
          await meetup(
            req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
              action: "CHECK_IN",
              targetUid: uid,
            }),
            { params: Promise.resolve({ roundId }) }
          )
        ).status
      ).toBe(200);
      expect(
        (
          await meetup(
            req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
              action: "COLLECT_ITEM",
              exchangeId: exId,
            }),
            { params: Promise.resolve({ roundId }) }
          )
        ).status
      ).toBe(200);
      expect(
        (
          await meetup(
            req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}/meetup`, "POST", {
              action: "DISTRIBUTE_ITEM",
              exchangeId: exId,
            }),
            { params: Promise.resolve({ roundId }) }
          )
        ).status
      ).toBe(200);
    }

    // All 3 recipients confirm receipt -> all 3 unlock distinct secret contributors
    const revealedContributors = new Set<string>();
    for (const idx of [1, 2, 3]) {
      mockGetServerSession.mockResolvedValue(makeMember(idx));
      const cfRes = await confirmReceipt(
        req(`http://localhost:3000/api/mystery-box/rounds/${roundId}/confirm-receipt`, "POST"),
        { params: Promise.resolve({ roundId }) }
      );
      expect(cfRes.status).toBe(200);
      const cfJson = (await cfRes.json()) as {
        data: { status: string; contributorRevealed: boolean; contributorName: string };
      };
      expect(cfJson.data.status).toBe("COMPLETED");
      expect(cfJson.data.contributorRevealed).toBe(true);
      expect(cfJson.data.contributorName).not.toBe(`Community Member ${idx}`);
      revealedContributors.add(cfJson.data.contributorName);
    }
    expect(revealedContributors.size).toBe(3);

    // Admin marks round COMPLETED
    mockGetServerSession.mockResolvedValue(ADMIN_SESSION);
    expect(
      (
        await updateRound(
          req(`http://localhost:3000/api/admin/mystery-box/rounds/${roundId}`, "PATCH", {
            status: "COMPLETED",
          }),
          { params: Promise.resolve({ roundId }) }
        )
      ).status
    ).toBe(200);
    expect(store.get(`mysteryBoxRounds/${roundId}`)?.status).toBe("COMPLETED");
  });
});
