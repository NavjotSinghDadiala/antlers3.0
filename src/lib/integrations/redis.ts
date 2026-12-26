import { Redis } from "@upstash/redis";
import { logger } from "@/lib/logger";

let redisClient: Redis | null = null;

// Short-lived bounded in-process L1 cache + single-flight coalescing strictly for
// non-sensitive public read caches (never auth, RBAC, or private user data).
const L1_MAX_ENTRIES = 50;
const L1_DEFAULT_TTL_MS = 15_000;
const l1Cache = new Map<string, { value: unknown; expiresAt: number }>();
const inFlight = new Map<string, Promise<unknown>>();

export function isRedisConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

function getRedisClient(): Redis | null {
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

function setL1Cache(key: string, value: unknown, ttlSeconds: number) {
  const ttlMs = Math.min(L1_DEFAULT_TTL_MS, Math.max(1000, ttlSeconds * 1000));
  if (l1Cache.size >= L1_MAX_ENTRIES && !l1Cache.has(key)) {
    const oldestKey = l1Cache.keys().next().value;
    if (oldestKey) l1Cache.delete(oldestKey);
  }
  l1Cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

/**
 * Fail-open cache helper for non-sensitive public data (e.g. public catalog,
 * public swap event summary). Never use for auth, RBAC, or private transactions.
 * Uses bounded 15s L1 memory cache + single-flight coalescing + Upstash Redis L2.
 */
export async function getOrSetPublicCache<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>
): Promise<T> {
  const now = Date.now();
  const l1Hit = l1Cache.get(key);
  if (l1Hit && l1Hit.expiresAt > now) {
    return l1Hit.value as T;
  }

  const pending = inFlight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const work = (async (): Promise<T> => {
    const client = getRedisClient();
    if (client) {
      try {
        const cached = await client.get<T>(key);
        if (cached !== null && cached !== undefined) {
          setL1Cache(key, cached, ttlSeconds);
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
    setL1Cache(key, fresh, ttlSeconds);

    if (client) {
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
    inFlight.delete(key);
  }
}

export async function invalidatePublicCache(key: string): Promise<void> {
  l1Cache.delete(key);
  const client = getRedisClient();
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
