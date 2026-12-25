import { Redis } from "@upstash/redis";
import { logger } from "@/lib/logger";

let redisClient: Redis | null = null;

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

/**
 * Fail-open cache helper for non-sensitive public data (e.g. public catalog,
 * public swap event summary). Never use for auth, RBAC, or private transactions.
 */
export async function getOrSetPublicCache<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>
): Promise<T> {
  const client = getRedisClient();
  if (!client) {
    return loader();
  }

  try {
    const cached = await client.get<T>(key);
    if (cached !== null && cached !== undefined) {
      return cached;
    }
  } catch (error) {
    logger.warn("Redis cache read failed; falling back to origin", {
      key,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  const fresh = await loader();

  try {
    await client.set(key, fresh, { ex: ttlSeconds });
  } catch (error) {
    logger.warn("Redis cache write failed", {
      key,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  return fresh;
}

export async function invalidatePublicCache(key: string): Promise<void> {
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
