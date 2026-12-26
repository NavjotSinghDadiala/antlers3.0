import { randomBytes } from "crypto";
import { Redis } from "@upstash/redis";
import { logger } from "@/lib/logger";

export interface PublicCacheRedisLike {
  eval<TData = unknown>(
    script: string,
    keys: string[],
    args: (string | number)[]
  ): Promise<TData>;
}

/**
 * Atomically reads the cached value and its generation token.
 * If `${key}:gen` is absent (first access OR after Redis eviction/flush), initializes it
 * with a fresh 128-bit cryptographic nonce (`ARGV[1]`) so no stale pre-eviction loader
 * can ever match the new generation token.
 */
const LUA_READ_WITH_GEN = `
local val = redis.call('GET', KEYS[1])
local gen = redis.call('GET', KEYS[2])
if not gen then
  gen = ARGV[1]
  redis.call('SET', KEYS[2], gen)
end
return { val, tostring(gen) }
`;

/**
 * Atomically publishes the loader result ONLY if `${key}:gen` STILL EXISTS and equals
 * the exact generation nonce observed before `loader()` ran.
 * If `${key}:gen` was invalidated, evicted, flushed, or re-initialized to a new nonce,
 * this script returns 0 and discards the stale write.
 */
const LUA_CONDITIONAL_SET = `
local cur = redis.call('GET', KEYS[2])
if cur and tostring(cur) == tostring(ARGV[1]) then
  redis.call('SET', KEYS[1], ARGV[2], 'EX', tonumber(ARGV[3]))
  return 1
end
return 0
`;

/**
 * Atomically rotates `${key}:gen` to a brand-new 128-bit cryptographic nonce (`ARGV[1]`)
 * and deletes the cached value (`KEYS[1]`).
 */
const LUA_INVALIDATE = `
redis.call('SET', KEYS[2], ARGV[1])
redis.call('DEL', KEYS[1])
return ARGV[1]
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

function newGenerationNonce(): string {
  return randomBytes(16).toString("hex");
}

/**
 * Creates an isolated per-instance public cache coordinator backed by shared Redis L2
 * with atomic Lua cryptographic generation nonces.
 *
 * Guarantees (when Redis coordination is reachable):
 * 1. Cross-instance immediate invalidation: NO local L1 cache; `LUA_INVALIDATE`
 *    atomically rotates `${key}:gen` to a fresh 128-bit nonce and deletes `${key}`.
 * 2. Eviction-proof & race-proof conditional publish: `LUA_CONDITIONAL_SET` requires
 *    `${key}:gen` to EXIST and match the exact pre-load nonce. Even if `${key}:gen` is
 *    evicted, flushed, or re-initialized while a loader is paused, the stale write is
 *    atomically discarded (never resets to '0').
 * 3. Per-instance single-flight coalescing (`inFlight`): 100 concurrent cold misses
 *    on one instance execute `loader()` once.
 * 4. Strict fail-open: Redis read/write/delete/Lua/timeout/malformed-response errors
 *    never crash requests or leave stuck promises; unversioned writes are skipped.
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
    const safeTtl = Math.max(1, Math.floor(ttlSeconds));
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
          const initNonce = newGenerationNonce();
          const result = await client.eval<[unknown, unknown]>(
            LUA_READ_WITH_GEN,
            [key, gKey],
            [initNonce]
          );

          if (!Array.isArray(result) || result.length < 2 || !result[1]) {
            throw new Error("Unexpected Redis Lua read response shape");
          }

          const rawVal = result[0];
          distributedStartGen = String(result[1]);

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

      // Publish ONLY if Redis generation nonce was observed cleanly AND neither local
      // nor distributed generation changed (or was evicted) while loader() was running.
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
            [distributedStartGen, serialized, safeTtl]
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
      await client.eval<string>(
        LUA_INVALIDATE,
        [key, genKeyFor(key)],
        [newGenerationNonce()]
      );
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
