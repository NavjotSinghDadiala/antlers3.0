import { Redis } from "@upstash/redis";
import { logger } from "@/lib/logger";

export interface PublicCacheRedisLike {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, opts?: { ex?: number }): Promise<unknown>;
  del(key: string): Promise<unknown>;
}

let redisClient: Redis | null = null;

export function isRedisConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

function getDefaultRedisClient(): PublicCacheRedisLike | null {
  if (!isRedisConfigured()) {
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    });
  }

  return redisClient;
}

/**
 * Creates an isolated per-instance public cache coordinator backed by shared Redis L2.
 *
 * Architectural guarantees for multi-instance serverless (Vercel):
 * 1. NO cross-instance stale L1 memory cache: Redis L2 is the single shared cache tier,
 *    so invalidating a key on Instance A immediately invalidates reads on Instance B.
 * 2. Per-instance single-flight coalescing (`inFlight`): 100 concurrent cold misses on
 *    one instance execute `loader()` once, eliminating cache stampedes.
 * 3. Invalidation-epoch guard: if `invalidatePublicCache(key)` runs while `loader()` is
 *    in flight, the stale result is NOT written back to Redis (prevents 300s poisoning).
 * 4. Strict fail-open: Redis outages, timeouts, or serialization errors never crash
 *    requests or leave stuck promises in `inFlight`.
 *
 * NEVER use for auth sessions, RBAC roles, or private user data.
 */
export function createPublicCacheManager(
  getClient: () => PublicCacheRedisLike | null
) {
  const inFlight = new Map<string, Promise<unknown>>();
  const invalidationEpoch = new Map<string, number>();

  async function getOrSetPublicCache<T>(
    key: string,
    ttlSeconds: number,
    loader: () => Promise<T>
  ): Promise<T> {
    const pending = inFlight.get(key);
    if (pending) {
      return pending as Promise<T>;
    }

    const startEpoch = invalidationEpoch.get(key) ?? 0;

    const work = (async (): Promise<T> => {
      const client = getClient();
      if (client) {
        try {
          const cached = await client.get<T>(key);
          if (
            cached !== null &&
            cached !== undefined &&
            (invalidationEpoch.get(key) ?? 0) === startEpoch
          ) {
            return cached;
          }
        } catch (error) {
          logger.warn("Redis cache read failed; falling back to origin", {
            key,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }

      const fresh = await loader();

      // Only write to shared Redis if the key was NOT invalidated while loader() was running
      if (client && (invalidationEpoch.get(key) ?? 0) === startEpoch) {
        try {
          await client.set(key, fresh, { ex: ttlSeconds });
        } catch (error) {
          logger.warn("Redis cache write failed", {
            key,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }

      return fresh;
    })();

    inFlight.set(key, work);
    try {
      return await work;
    } finally {
      if (inFlight.get(key) === work) {
        inFlight.delete(key);
      }
    }
  }

  async function invalidatePublicCache(key: string): Promise<void> {
    invalidationEpoch.set(key, (invalidationEpoch.get(key) ?? 0) + 1);
    inFlight.delete(key);

    const client = getClient();
    if (!client) return;

    try {
      await client.del(key);
    } catch (error) {
      logger.warn("Redis cache invalidation failed", {
        key,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return {
    getOrSetPublicCache,
    invalidatePublicCache,
    _getInFlightSize: () => inFlight.size,
  };
}

const defaultManager = createPublicCacheManager(getDefaultRedisClient);

export const getOrSetPublicCache = defaultManager.getOrSetPublicCache;
export const invalidatePublicCache = defaultManager.invalidatePublicCache;
