import { Redis } from "@upstash/redis";
import { logger } from "@/lib/logger";

export interface PublicCacheRedisLike {
  eval<TData = unknown>(
    script: string,
    keys: string[],
    args: (string | number)[]
  ): Promise<TData>;
}

const LUA_READ_WITH_GEN = `
local val = redis.call('GET', KEYS[1])
local gen = redis.call('GET', KEYS[2])
if not gen then gen = '0' end
return { val, tostring(gen) }
`;

const LUA_CONDITIONAL_SET = `
local cur = redis.call('GET', KEYS[2])
if not cur then cur = '0' end
if tostring(cur) == tostring(ARGV[1]) then
  redis.call('SET', KEYS[1], ARGV[2], 'EX', tonumber(ARGV[3]))
  return 1
end
return 0
`;

const LUA_INVALIDATE = `
local nextGen = redis.call('INCR', KEYS[2])
redis.call('DEL', KEYS[1])
return tostring(nextGen)
`;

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

function genKeyFor(key: string): string {
  return `${key}:gen`;
}

/**
 * Creates an isolated per-instance public cache coordinator backed by shared Redis L2
 * with atomic Lua distributed generation checks.
 *
 * Guarantees (when Redis coordination is reachable):
 * 1. Cross-instance immediate invalidation: NO local L1 cache; `LUA_INVALIDATE`
 *    atomically increments `${key}:gen` and deletes `${key}` in Redis.
 * 2. Cross-instance stale-write prevention: `LUA_CONDITIONAL_SET` atomically verifies
 *    `${key}:gen` is still equal to the generation observed before `loader()` ran.
 *    A paused loader on Instance B CANNOT overwrite Redis after Instance A invalidates.
 * 3. Per-instance single-flight coalescing (`inFlight`): 100 concurrent cold misses
 *    on one instance execute `loader()` once.
 * 4. Strict fail-open: Redis read/write/delete/Lua/timeout errors never break requests
 *    or leave stuck promises. When Redis is unavailable, requests fall back directly to
 *    `loader()` (and skip unversioned writes so stale data is not published).
 *
 * NEVER use for auth sessions, RBAC roles, or private user data.
 */
export function createPublicCacheManager(
  getClient: () => PublicCacheRedisLike | null
) {
  const inFlight = new Map<string, Promise<unknown>>();
  const localEpoch = new Map<string, number>();

  async function getOrSetPublicCache<T>(
    key: string,
    ttlSeconds: number,
    loader: () => Promise<T>
  ): Promise<T> {
    const pending = inFlight.get(key);
    if (pending) {
      return pending as Promise<T>;
    }

    const startLocalEpoch = localEpoch.get(key) ?? 0;
    const gKey = genKeyFor(key);

    const work = (async (): Promise<T> => {
      const client = getClient();
      let distributedStartGen: string | null = null;

      if (client) {
        try {
          const result = await client.eval<[unknown, string | number]>(
            LUA_READ_WITH_GEN,
            [key, gKey],
            []
          );
          const rawVal = Array.isArray(result) ? result[0] : null;
          const genVal = Array.isArray(result) ? result[1] : "0";
          distributedStartGen = String(genVal ?? "0");

          if (
            rawVal !== null &&
            rawVal !== undefined &&
            (localEpoch.get(key) ?? 0) === startLocalEpoch
          ) {
            if (typeof rawVal === "string") {
              return JSON.parse(rawVal) as T;
            }
            return rawVal as T;
          }
        } catch (error) {
          logger.warn("Redis cache read failed; falling back to origin", {
            key,
            error: error instanceof Error ? error.message : String(error),
          });
          distributedStartGen = null;
        }
      }

      const fresh = await loader();

      // Publish ONLY if Redis generation was observed cleanly AND neither local nor
      // distributed generation changed while loader() was running.
      if (
        client &&
        distributedStartGen !== null &&
        (localEpoch.get(key) ?? 0) === startLocalEpoch
      ) {
        try {
          const serialized = JSON.stringify(fresh);
          await client.eval<number>(
            LUA_CONDITIONAL_SET,
            [key, gKey],
            [distributedStartGen, serialized, ttlSeconds]
          );
        } catch (error) {
          logger.warn("Redis cache conditional write failed", {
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
    localEpoch.set(key, (localEpoch.get(key) ?? 0) + 1);
    inFlight.delete(key);

    const client = getClient();
    if (!client) return;

    try {
      await client.eval<string>(LUA_INVALIDATE, [key, genKeyFor(key)], []);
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
