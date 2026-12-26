import { describe, expect, it, vi } from "vitest";
import {
  createPublicCacheManager,
  type PublicCacheRedisLike,
} from "@/lib/integrations/redis";

/**
 * Faithful in-memory atomic Redis Lua simulator supporting the exact 3 Lua scripts
 * used by `createPublicCacheManager` (READ_WITH_GEN, CONDITIONAL_SET, INVALIDATE).
 */
function makeSharedMockRedis() {
  const map = new Map<string, string>();
  let failRead = false;
  let failWrite = false;
  let failInvalidate = false;

  const client: PublicCacheRedisLike = {
    eval: async <TData = unknown>(
      script: string,
      keys: string[],
      args: (string | number)[]
    ): Promise<TData> => {
      const [valKey, genKey] = keys;

      if (script.includes("INCR")) {
        if (failInvalidate) throw new Error("Redis Lua invalidation/INCR error");
        const next = String(Number(map.get(genKey) ?? "0") + 1);
        map.set(genKey, next);
        map.delete(valKey);
        return next as TData;
      }

      if (script.includes("SET")) {
        if (failWrite) throw new Error("Redis Lua conditional write error");
        const cur = map.get(genKey) ?? "0";
        if (String(cur) === String(args[0])) {
          map.set(valKey, String(args[1]));
          return 1 as TData;
        }
        return 0 as TData;
      }

      // READ_WITH_GEN
      if (failRead) throw new Error("Redis read timeout");
      const val = map.has(valKey) ? map.get(valKey)! : null;
      const gen = map.get(genKey) ?? "0";
      return [val, gen] as TData;
    },
  };

  return {
    client,
    map,
    setFailRead: (v: boolean) => {
      failRead = v;
    },
    setFailWrite: (v: boolean) => {
      failWrite = v;
    },
    setFailInvalidate: (v: boolean) => {
      failInvalidate = v;
    },
  };
}

describe("Distributed Multi-Instance Cache Consistency, Cross-Instance Race & Redis Failure Modes", () => {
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

    // Restarted Instance C reads fresh v2 from shared Redis
    const instanceC = createPublicCacheManager(() => sharedRedis.client);
    const resC = await instanceC.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resC.items).toHaveLength(0);
    expect(loadFromDb).toHaveBeenCalledTimes(2);
  });

  it("CROSS-INSTANCE RACE (FIXED): Instance B paused loader (v1) CANNOT overwrite Redis after Instance A invalidates (v2), so Instance C receives v2", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instanceA = createPublicCacheManager(() => sharedRedis.client);
    const instanceB = createPublicCacheManager(() => sharedRedis.client);
    const instanceC = createPublicCacheManager(() => sharedRedis.client);

    let dbVersion = 1;
    let resumeInstanceB!: (val: { version: number }) => void;
    const pausedB = new Promise<{ version: number }>((resolve) => {
      resumeInstanceB = resolve;
    });

    // 1-3. Instance B reads gen=0, reads old Firestore v1, pauses before publishing
    const bRequest = instanceB.getOrSetPublicCache("antlers3:public:items", 300, async () => {
      const staleSnapshot = { version: dbVersion };
      await pausedB;
      return staleSnapshot;
    });

    await new Promise((r) => setTimeout(r, 15));

    // 4-5. Instance A updates DB to v2 and atomically increments gen -> 1 & deletes key
    dbVersion = 2;
    await instanceA.invalidatePublicCache("antlers3:public:items");
    expect(sharedRedis.map.get("antlers3:public:items:gen")).toBe("1");

    // 6-7. Resume Instance B -> Lua sees curGen (1) != startGen (0) -> discards stale v1!
    resumeInstanceB({ version: 1 });
    const resB = await bRequest;
    expect(resB).toEqual({ version: 1 });
    expect(sharedRedis.map.has("antlers3:public:items")).toBe(false);

    // 8. Instance C requests the key -> loads fresh v2 and caches it cleanly at gen=1!
    const resC = await instanceC.getOrSetPublicCache("antlers3:public:items", 300, async () => ({
      version: dbVersion,
    }));
    expect(resC).toEqual({ version: 2 });
    expect(JSON.parse(sharedRedis.map.get("antlers3:public:items")!)).toEqual({ version: 2 });
  });

  it("Coalesces 100 concurrent requests to one cold key into a single loader execution", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instance = createPublicCacheManager(() => sharedRedis.client);

    let loaderCalls = 0;
    const loader = async () => {
      loaderCalls++;
      await new Promise((r) => setTimeout(r, 25));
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

  it("Handles multiple simultaneous cold keys independently", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instance = createPublicCacheManager(() => sharedRedis.client);

    const [a, b, c] = await Promise.all([
      instance.getOrSetPublicCache("key:items", 60, async () => "items-v1"),
      instance.getOrSetPublicCache("key:swaps", 60, async () => "swaps-v1"),
      instance.getOrSetPublicCache("key:mystery", 60, async () => "mystery-v1"),
    ]);

    expect([a, b, c]).toEqual(["items-v1", "swaps-v1", "mystery-v1"]);
    expect(instance._getInFlightSize()).toBe(0);
  });

  it("Fails open cleanly on Redis read, write, invalidation/INCR, and Lua errors without publishing unversioned data", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instance = createPublicCacheManager(() => sharedRedis.client);

    // Read failure -> falls back to loader AND does NOT write unversioned data to Redis
    sharedRedis.setFailRead(true);
    const res1 = await instance.getOrSetPublicCache("key:readfail", 60, async () => ({ ok: 1 }));
    expect(res1).toEqual({ ok: 1 });
    expect(sharedRedis.map.has("key:readfail")).toBe(false);

    // Write / Lua conditional set failure -> still returns fresh data
    sharedRedis.setFailRead(false);
    sharedRedis.setFailWrite(true);
    const res2 = await instance.getOrSetPublicCache("key:writefail", 60, async () => ({ ok: 2 }));
    expect(res2).toEqual({ ok: 2 });

    // Invalidation / INCR failure -> fail-open (never throws unhandled rejection)
    sharedRedis.setFailWrite(false);
    sharedRedis.setFailInvalidate(true);
    await expect(instance.invalidatePublicCache("key:invfail")).resolves.toBeUndefined();
    expect(instance._getInFlightSize()).toBe(0);
  });

  it("Cleans up in-flight promise when loader/Firestore fails or times out so next request recovers", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instance = createPublicCacheManager(() => sharedRedis.client);

    let shouldFail = true;
    const loader = async () => {
      if (shouldFail) throw new Error("Firestore loader timeout");
      return { recovered: true };
    };

    await expect(
      instance.getOrSetPublicCache("key:flaky", 60, loader)
    ).rejects.toThrow(/Firestore loader timeout/);
    expect(instance._getInFlightSize()).toBe(0);

    shouldFail = false;
    const recovered = await instance.getOrSetPublicCache("key:flaky", 60, loader);
    expect(recovered).toEqual({ recovered: true });
  });
});
