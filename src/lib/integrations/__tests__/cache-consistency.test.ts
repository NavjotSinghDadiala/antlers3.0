import { describe, expect, it, vi } from "vitest";
import {
  createPublicCacheManager,
  type PublicCacheRedisLike,
} from "@/lib/integrations/redis";

function makeSharedMockRedis() {
  const map = new Map<string, string>();
  let failGet = false;
  let failSet = false;

  const client: PublicCacheRedisLike = {
    get: async <T>(key: string): Promise<T | null> => {
      if (failGet) throw new Error("Redis connection timeout");
      const raw = map.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    },
    set: async (key: string, value: unknown) => {
      if (failSet) throw new Error("Redis serialization/write error");
      map.set(key, JSON.stringify(value));
      return "OK";
    },
    del: async (key: string) => {
      map.delete(key);
      return 1;
    },
  };

  return {
    client,
    map,
    setFailGet: (v: boolean) => {
      failGet = v;
    },
    setFailSet: (v: boolean) => {
      failSet = v;
    },
  };
}

describe("Distributed Multi-Instance Cache Consistency & Stampede Verification", () => {
  it("Two independent serverless instances see updated data immediately after invalidation (zero L1 staleness)", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instanceA = createPublicCacheManager(() => sharedRedis.client);
    const instanceB = createPublicCacheManager(() => sharedRedis.client);

    let dbState = { items: [{ id: "1", name: "Acoustic Guitar", status: "APPROVED" }] };
    const loadFromDb = vi.fn(async () => ({ items: [...dbState.items] }));

    // Instance A reads & caches v1 in shared Redis
    const resA1 = await instanceA.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resA1.items).toHaveLength(1);
    expect(loadFromDb).toHaveBeenCalledTimes(1);

    // Instance B reads from shared Redis (0 DB reads)
    const resB1 = await instanceB.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resB1.items).toHaveLength(1);
    expect(loadFromDb).toHaveBeenCalledTimes(1);

    // Admin removes/rejects item on Instance A and invalidates Redis
    dbState = { items: [] };
    await instanceA.invalidatePublicCache("antlers3:public:items");

    // BOTH Instance B and Instance A immediately see the updated empty list (0s stale window!)
    const resB2 = await instanceB.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resB2.items).toHaveLength(0);
    const resA2 = await instanceA.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resA2.items).toHaveLength(0);

    // Instance restart (brand-new Instance C) reads fresh v2 from shared Redis
    const instanceC = createPublicCacheManager(() => sharedRedis.client);
    const resC = await instanceC.getOrSetPublicCache("antlers3:public:items", 300, loadFromDb);
    expect(resC.items).toHaveLength(0);
    expect(loadFromDb).toHaveBeenCalledTimes(2); // only 1 initial + 1 post-invalidation
  });

  it("Coalesces 100 concurrent requests to one cold key into a single loader execution (stampede protection)", async () => {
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

  it("Handles multiple simultaneous cold keys independently without cross-key blocking", async () => {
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

  it("Fails open when Redis is unavailable or serialization/write fails", async () => {
    const sharedRedis = makeSharedMockRedis();
    sharedRedis.setFailGet(true);
    sharedRedis.setFailSet(true);
    const instance = createPublicCacheManager(() => sharedRedis.client);

    const res = await instance.getOrSetPublicCache("key:failopen", 60, async () => ({
      ok: true,
    }));
    expect(res).toEqual({ ok: true });
    expect(instance._getInFlightSize()).toBe(0);
  });

  it("Cleans up in-flight promise when loader/Firestore fails so subsequent requests recover", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instance = createPublicCacheManager(() => sharedRedis.client);

    let shouldFail = true;
    const loader = async () => {
      if (shouldFail) throw new Error("Firestore temporarily unavailable");
      return { recovered: true };
    };

    await expect(
      instance.getOrSetPublicCache("key:flaky", 60, loader)
    ).rejects.toThrow(/Firestore temporarily unavailable/);
    expect(instance._getInFlightSize()).toBe(0);

    shouldFail = false;
    const recovered = await instance.getOrSetPublicCache("key:flaky", 60, loader);
    expect(recovered).toEqual({ recovered: true });
  });

  it("Prevents stale write-back to Redis when invalidatePublicCache fires while loader() is running", async () => {
    const sharedRedis = makeSharedMockRedis();
    const instance = createPublicCacheManager(() => sharedRedis.client);

    let resolveStaleLoader!: (val: { version: number }) => void;
    const stalePromise = new Promise<{ version: number }>((res) => {
      resolveStaleLoader = res;
    });

    // Start slow read of v1
    const inFlightRead = instance.getOrSetPublicCache(
      "key:race",
      300,
      () => stalePromise
    );

    // While v1 is still in flight, admin updates DB to v2 and invalidates cache
    await instance.invalidatePublicCache("key:race");

    // Slow v1 loader finally finishes -> MUST NOT write stale v1 into shared Redis!
    resolveStaleLoader({ version: 1 });
    await inFlightRead;

    expect(sharedRedis.map.has("key:race")).toBe(false);

    // Next read fetches fresh v2 and populates Redis cleanly
    const fresh = await instance.getOrSetPublicCache("key:race", 300, async () => ({
      version: 2,
    }));
    expect(fresh).toEqual({ version: 2 });
    expect(JSON.parse(sharedRedis.map.get("key:race")!)).toEqual({ version: 2 });
  });
});
