import { describe, expect, it, vi } from "vitest";
import type { PublicCacheOutbox } from "@/lib/integrations/cache-outbox.server";
import {
  createPublicCacheManager,
  type PublicCacheRedisLike,
} from "@/lib/integrations/redis";

function makeSharedMockOutbox() {
  const docs = new Map<
    string,
    { intentVersion: number; completedVersion: number; status: "PENDING" | "COMPLETED" }
  >();
  let getPendingCalls = 0;

  const outbox: PublicCacheOutbox = {
    async recordPending(key: string) {
      const prev = docs.get(key);
      const nextVersion = (prev?.intentVersion ?? 0) + 1;
      docs.set(key, {
        intentVersion: nextVersion,
        completedVersion: prev?.completedVersion ?? 0,
        status: "PENDING",
      });
      return nextVersion;
    },
    async getPending(key: string) {
      getPendingCalls++;
      const d = docs.get(key);
      if (!d || d.status !== "PENDING" || d.intentVersion <= d.completedVersion) {
        return null;
      }
      return { intentVersion: d.intentVersion };
    },
    async markCompleted(key: string, expectedVersion: number) {
      const d = docs.get(key);
      if (!d) return true;
      if (d.intentVersion !== expectedVersion) return false;
      docs.set(key, {
        intentVersion: d.intentVersion,
        completedVersion: expectedVersion,
        status: "COMPLETED",
      });
      return true;
    },
  };

  return {
    outbox,
    docs,
    getReadCount: () => getPendingCalls,
  };
}

/**
 * Faithful in-memory atomic Redis Lua simulator implementing the exact 3 Lua scripts
 * in `src/lib/integrations/redis.ts` (eviction-proof cryptographic generation nonces).
 */
function makeSharedMockRedis() {
  const map = new Map<string, string>();
  let failRead = false;
  let failWrite = false;
  let failInvalidate = false;
  let corruptReadResponse = false;

  const client: PublicCacheRedisLike = {
    eval: async <TData = unknown>(
      script: string,
      keys: string[],
      args: (string | number)[]
    ): Promise<TData> => {
      const [valKey, genKey] = keys;

      // LUA_INVALIDATE
      if (script.includes("DEL")) {
        if (failInvalidate) throw new Error("Redis Lua invalidation error");
        map.set(genKey, String(args[0]));
        map.delete(valKey);
        return String(args[0]) as TData;
      }

      // LUA_CONDITIONAL_SET
      if (script.includes("EX")) {
        if (failWrite) throw new Error("Redis Lua conditional write error");
        const cur = map.get(genKey);
        if (cur && String(cur) === String(args[0])) {
          map.set(valKey, String(args[1]));
          return 1 as TData;
        }
        return 0 as TData;
      }

      // LUA_READ_WITH_GEN
      if (failRead) throw new Error("Redis read timeout");
      if (corruptReadResponse) return "unexpected-string" as TData;
      const val = map.has(valKey) ? map.get(valKey)! : null;
      let gen = map.get(genKey);
      if (!gen) {
        gen = String(args[0]);
        map.set(genKey, gen);
      }
      return [val, gen] as TData;
    },
  };

  return {
    client,
    map,
    evictGenKey: (key: string) => map.delete(`${key}:gen`),
    flushAll: () => map.clear(),
    setFailRead: (v: boolean) => {
      failRead = v;
    },
    setFailWrite: (v: boolean) => {
      failWrite = v;
    },
    setFailInvalidate: (v: boolean) => {
      failInvalidate = v;
    },
    setCorruptReadResponse: (v: boolean) => {
      corruptReadResponse = v;
    },
  };
}

describe("Eviction-Proof Distributed Cache Consistency, Lua Correctness & Failure Modes", () => {
  it("Two independent serverless instances see updated data immediately after invalidation", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instanceA = createPublicCacheManager(() => sharedRedis.client);
    const instanceB = createPublicCacheManager(() => sharedRedis.client);

    let dbState = { items: [{ id: "1", name: "Acoustic Guitar", status: "APPROVED" }] };
    const loadFromDb = vi.fn(async () => ({ items: [...dbState.items] }));

    const resA1 = await instanceA.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resA1.items).toHaveLength(1);
    expect(loadFromDb).toHaveBeenCalledTimes(1);

    const resB1 = await instanceB.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resB1.items).toHaveLength(1);
    expect(loadFromDb).toHaveBeenCalledTimes(1);

    dbState = { items: [] };
    await instanceA.invalidatePublicCache("antlers3:public:items");

    const resB2 = await instanceB.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resB2.items).toHaveLength(0);
    const resA2 = await instanceA.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resA2.items).toHaveLength(0);

    const instanceC = createPublicCacheManager(() => sharedRedis.client);
    const resC = await instanceC.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resC.items).toHaveLength(0);
    expect(loadFromDb).toHaveBeenCalledTimes(2);
  });

  it("CROSS-INSTANCE RACE: Instance B paused loader (v1) CANNOT overwrite Redis after Instance A invalidates (v2)", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instanceA = createPublicCacheManager(() => sharedRedis.client);
    const instanceB = createPublicCacheManager(() => sharedRedis.client);
    const instanceC = createPublicCacheManager(() => sharedRedis.client);

    let dbVersion = 1;
    let resumeB!: () => void;
    const pausedB = new Promise<void>((resolve) => {
      resumeB = resolve;
    });

    const bRequest = instanceB.getOrSetPublicCache("antlers3:public:items", 300, async () => {
      const stale = { version: dbVersion };
      await pausedB;
      return stale;
    });

    await new Promise((r) => setTimeout(r, 10));
    const genBefore = sharedRedis.map.get("antlers3:public:items:gen");
    expect(genBefore).toMatch(/^[a-f0-9]{32}$/);

    dbVersion = 2;
    await instanceA.invalidatePublicCache("antlers3:public:items");
    expect(sharedRedis.map.get("antlers3:public:items:gen")).not.toBe(genBefore);

    resumeB();
    await bRequest;
    expect(sharedRedis.map.has("antlers3:public:items")).toBe(false);

    const resC = await instanceC.getOrSetPublicCache("antlers3:public:items", 300, async () => ({
      version: dbVersion,
    }));
    expect(resC).toEqual({ version: 2 });
  });

  it("GENERATION-KEY EVICTION / FLUSH: paused loader (v1) CANNOT write stale data even if :gen key is evicted or Redis flushes and re-initializes", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instanceA = createPublicCacheManager(() => sharedRedis.client);
    const instanceB = createPublicCacheManager(() => sharedRedis.client);
    const instanceC = createPublicCacheManager(() => sharedRedis.client);

    let dbVersion = 1;
    let resumeB!: () => void;
    const pausedB = new Promise<void>((resolve) => {
      resumeB = resolve;
    });

    // Instance B observes nonce_1, reads v1, pauses
    const bRequest = instanceB.getOrSetPublicCache("antlers3:public:items", 300, async () => {
      const stale = { version: dbVersion };
      await pausedB;
      return stale;
    });
    await new Promise((r) => setTimeout(r, 10));

    // Case 1: Instance A mutates to v2, invalidates, AND Redis evicts/flushes :gen completely!
    dbVersion = 2;
    await instanceA.invalidatePublicCache("antlers3:public:items");
    sharedRedis.evictGenKey("antlers3:public:items");
    expect(sharedRedis.map.has("antlers3:public:items:gen")).toBe(false);

    // Instance B resumes while :gen is missing -> LUA_CONDITIONAL_SET requires cur to exist -> discards v1!
    resumeB();
    await bRequest;
    expect(sharedRedis.map.has("antlers3:public:items")).toBe(false);

    // Case 2: Even if Redis flushes & Instance C re-initializes :gen with a fresh random nonce,
    // an older paused loader still cannot match C's new 128-bit nonce!
    const resC = await instanceC.getOrSetPublicCache("antlers3:public:items", 300, async () => ({
      version: dbVersion,
    }));
    expect(resC).toEqual({ version: 2 });
  });

  it("Coalesces 100 concurrent requests to one cold key into a single loader execution", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instance = createPublicCacheManager(() => sharedRedis.client);

    let loaderCalls = 0;
    const loader = async () => {
      loaderCalls++;
      await new Promise((r) => setTimeout(r, 20));
      return { count: 42 };
    };

    const results = await Promise.all(
      Array.from({ length: 100 }, () =>
        instance.getOrSetPublicCache("antlers3:public:mystery-box-rounds", 120, loader)
      )
    );

    expect(loaderCalls).toBe(1);
    expect(results.every((r) => r.count === 42)).toBe(true);
    expect(instance._getInFlightSize()).toBe(0);
  });

  it("Fails open cleanly on Redis read/write/invalidation errors and unexpected Redis response shapes", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instance = createPublicCacheManager(() => sharedRedis.client);

    sharedRedis.setFailRead(true);
    expect(
      await instance.getOrSetPublicCache("key:readfail", 60, async () => ({ ok: 1 }))
    ).toEqual({ ok: 1 });
    expect(sharedRedis.map.has("key:readfail")).toBe(false);

    sharedRedis.setFailRead(false);
    sharedRedis.setCorruptReadResponse(true);
    expect(
      await instance.getOrSetPublicCache("key:corrupt", 60, async () => ({ ok: 2 }))
    ).toEqual({ ok: 2 });
    expect(sharedRedis.map.has("key:corrupt")).toBe(false);

    sharedRedis.setCorruptReadResponse(false);
    sharedRedis.setFailWrite(true);
    expect(
      await instance.getOrSetPublicCache("key:writefail", 60, async () => ({ ok: 3 }))
    ).toEqual({ ok: 3 });

    sharedRedis.setFailWrite(false);
    sharedRedis.setFailInvalidate(true);
    const invResult = await instance.invalidatePublicCache("key:invfail");
    expect(invResult.ok).toBe(false);
    expect(invResult.attempts).toBe(2);
    expect(instance._hasPendingInvalidation("key:invfail")).toBe(true);
    expect(instance._getInFlightSize()).toBe(0);
  });

  it("FAILED INVALIDATION FAIL-SAFE & SELF-HEALING: Redis invalidation fails while reads work -> bypasses stale v1 -> recovers & purges Redis for ALL instances when Redis recovers", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instanceA = createPublicCacheManager(() => sharedRedis.client, { retryDelayMs: 0 });
    const instanceB = createPublicCacheManager(() => sharedRedis.client, { retryDelayMs: 0 });

    let dbVersion = 1;
    const loadFromDb = vi.fn(async () => ({ version: dbVersion }));

    // 1-2. Firestore has v1 and Redis caches v1
    expect(
      await instanceA.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb)
    ).toEqual({ version: 1 });
    expect(JSON.parse(sharedRedis.map.get("antlers3:public:items")!)).toEqual({ version: 1 });

    // 3-4. Mutation commits v2 to Firestore, but Redis invalidation FAILS while Redis reads still work!
    dbVersion = 2;
    sharedRedis.setFailInvalidate(true);
    const invRes = await instanceA.invalidatePublicCache("antlers3:public:items");
    expect(invRes.ok).toBe(false);
    expect(instanceA._hasPendingInvalidation("antlers3:public:items")).toBe(true);
    // Stale v1 is still physically in Redis because invalidation failed
    expect(JSON.parse(sharedRedis.map.get("antlers3:public:items")!)).toEqual({ version: 1 });

    // While Redis invalidation is STILL failing, Instance A MUST bypass stale v1 and return fresh v2
    const duringOutage = await instanceA.getOrSetPublicCache(
      "antlers3:public:items",
      300,
      loadFromDb
    );
    expect(duringOutage).toEqual({ version: 2 });
    expect(instanceA._hasPendingInvalidation("antlers3:public:items")).toBe(true);

    // 5-6. Redis recovers -> Instance A's next read self-heals Redis (purges stale v1, repopulates v2)
    sharedRedis.setFailInvalidate(false);
    const afterRecoveryA = await instanceA.getOrSetPublicCache(
      "antlers3:public:items",
      300,
      loadFromDb
    );
    expect(afterRecoveryA).toEqual({ version: 2 });
    expect(instanceA._hasPendingInvalidation("antlers3:public:items")).toBe(false);
    expect(JSON.parse(sharedRedis.map.get("antlers3:public:items")!)).toEqual({ version: 2 });

    // Independent Instance B now reads fresh v2 directly from Redis (0 extra DB reads!)
    const callsBeforeB = loadFromDb.mock.calls.length;
    const afterRecoveryB = await instanceB.getOrSetPublicCache(
      "antlers3:public:items",
      300,
      loadFromDb
    );
    expect(afterRecoveryB).toEqual({ version: 2 });
    expect(loadFromDb.mock.calls.length).toBe(callsBeforeB);
  });

  it("TRANSIENT INVALIDATION TIMEOUT: automatic single retry heals a 1-shot Redis timeout immediately", async () => {
    const sharedRedis = makeSharedMockRedis();
    let failCount = 0;
    const flakyClient: PublicCacheRedisLike = {
      eval: async <TData = unknown>(
        script: string,
        keys: string[],
        args: (string | number)[]
      ): Promise<TData> => {
        if (script.includes("DEL") && failCount === 0) {
          failCount++;
          throw new Error("Transient Redis timeout");
        }
        return sharedRedis.client.eval<TData>(script, keys, args);
      },
    };

    const instanceA = createPublicCacheManager(() => flakyClient, { retryDelayMs: 0 });
    const instanceB = createPublicCacheManager(() => sharedRedis.client, { retryDelayMs: 0 });

    let dbVersion = 1;
    await instanceA.getOrSetPublicCache("antlers3:public:swap-events", 300, async () => ({
      version: dbVersion,
    }));

    dbVersion = 2;
    const inv = await instanceA.invalidatePublicCache("antlers3:public:swap-events");
    expect(inv.ok).toBe(true);
    expect(inv.attempts).toBe(2);
    expect(instanceA._hasPendingInvalidation("antlers3:public:swap-events")).toBe(false);

    // Instance B immediately sees fresh v2!
    const resB = await instanceB.getOrSetPublicCache(
      "antlers3:public:swap-events",
      300,
      async () => ({ version: dbVersion })
    );
    expect(resB).toEqual({ version: 2 });
  });

  it("Handles concurrent invalidations and cache repopulation cleanly without stuck promises", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instanceA = createPublicCacheManager(() => sharedRedis.client);
    const instanceB = createPublicCacheManager(() => sharedRedis.client);

    let v = 1;
    await Promise.all([
      instanceA.getOrSetPublicCache("key:churn", 60, async () => ({ v })),
      (async () => {
        v = 2;
        await instanceB.invalidatePublicCache("key:churn");
      })(),
      instanceB.getOrSetPublicCache("key:churn", 60, async () => ({ v })),
    ]);

    const finalRead = await instanceA.getOrSetPublicCache("key:churn", 60, async () => ({ v }));
    expect(finalRead.v).toBe(2);
    expect(instanceA._getInFlightSize()).toBe(0);
    expect(instanceB._getInFlightSize()).toBe(0);
  });

  it("CROSS-INSTANCE FAILED INVALIDATION (FIXED VIA DURABLE OUTBOX): Instance A fails invalidation twice -> Redis recovers -> Instance B reads FIRST -> receives v2 and heals Redis", async () => {
    const sharedRedis = makeSharedMockRedis();
    const sharedOutbox = makeSharedMockOutbox();
    const instanceA = createPublicCacheManager(() => sharedRedis.client, {
      retryDelayMs: 0,
      outbox: sharedOutbox.outbox,
      outboxPollIntervalMs: 5000,
    });
    const instanceB = createPublicCacheManager(() => sharedRedis.client, {
      retryDelayMs: 0,
      outbox: sharedOutbox.outbox,
      outboxPollIntervalMs: 5000,
    });

    let dbVersion = 1;
    // 1. Redis contains cached v1
    await instanceA.getOrSetPublicCache("antlers3:public:items", 300, async () => ({
      version: dbVersion,
    }));

    // 2-4. Instance A commits v2, Redis invalidation fails twice -> durable outbox intent recorded
    dbVersion = 2;
    sharedRedis.setFailInvalidate(true);
    const inv = await instanceA.invalidatePublicCache("antlers3:public:items");
    expect(inv.ok).toBe(false);
    expect(inv.outboxRecorded).toBe(true);
    expect(sharedOutbox.docs.get("antlers3:public:items")?.status).toBe("PENDING");

    // 5. Redis recovers
    sharedRedis.setFailInvalidate(false);

    // 6-7. Independent Instance B reads FIRST (before Instance A ever gets another request!)
    const resB = await instanceB.getOrSetPublicCache("antlers3:public:items", 300, async () => ({
      version: dbVersion,
    }));
    expect(resB).toEqual({ version: 2 });
    expect(sharedOutbox.docs.get("antlers3:public:items")?.status).toBe("COMPLETED");
    expect(JSON.parse(sharedRedis.map.get("antlers3:public:items")!)).toEqual({ version: 2 });

    // Ordinary warm cache hits within outboxPollIntervalMs do NOT query outbox/Firestore again!
    const readsBefore = sharedOutbox.getReadCount();
    const warm1 = await instanceB.getOrSetPublicCache("antlers3:public:items", 300, async () => ({
      version: 999,
    }));
    const warm2 = await instanceB.getOrSetPublicCache("antlers3:public:items", 300, async () => ({
      version: 999,
    }));
    expect(warm1).toEqual({ version: 2 });
    expect(warm2).toEqual({ version: 2 });
    expect(sharedOutbox.getReadCount()).toBe(readsBefore);
  });

  it("CRASH RECOVERY & CONCURRENT MUTATIONS: Instance A crashes after durable outbox write, concurrent v3 mutation prevents stale v2 worker from marking outbox complete", async () => {
    const sharedRedis = makeSharedMockRedis();
    const sharedOutbox = makeSharedMockOutbox();
    const instanceB = createPublicCacheManager(() => sharedRedis.client, {
      retryDelayMs: 0,
      outbox: sharedOutbox.outbox,
      outboxPollIntervalMs: 0,
    });

    // Seed v1 in Redis
    await instanceB.getOrSetPublicCache("antlers3:public:items", 300, async () => ({ version: 1 }));

    // Instance A commits v2 + durable outbox intentVersion=1 and CRASHES before ever calling Redis!
    const v2Intent = await sharedOutbox.outbox.recordPending("antlers3:public:items");
    expect(v2Intent).toBe(1);

    // Meanwhile, concurrent mutation commits v3 -> bumps intentVersion=2
    const v3Intent = await sharedOutbox.outbox.recordPending("antlers3:public:items");
    expect(v3Intent).toBe(2);

    // An older worker trying to mark intentVersion=1 complete MUST fail CAS (keeps status=PENDING for v3!)
    expect(await sharedOutbox.outbox.markCompleted("antlers3:public:items", 1)).toBe(false);
    expect(sharedOutbox.docs.get("antlers3:public:items")?.status).toBe("PENDING");

    // Duplicate/failing outbox processing while Redis is down MUST NOT lose the intent
    sharedRedis.setFailInvalidate(true);
    expect(await instanceB.drainPendingOutbox(["antlers3:public:items"])).toBe(0);
    expect(sharedOutbox.docs.get("antlers3:public:items")?.status).toBe("PENDING");

    // Redis recovers -> Instance B drains outbox (idempotent) & serves fresh v3
    sharedRedis.setFailInvalidate(false);
    expect(await instanceB.drainPendingOutbox(["antlers3:public:items"])).toBe(1);
    expect(await instanceB.drainPendingOutbox(["antlers3:public:items"])).toBe(0); // duplicate drain is idempotent no-op
    expect(sharedOutbox.docs.get("antlers3:public:items")?.status).toBe("COMPLETED");

    const resB = await instanceB.getOrSetPublicCache("antlers3:public:items", 300, async () => ({
      version: 3,
    }));
    expect(resB).toEqual({ version: 3 });
  });
});
