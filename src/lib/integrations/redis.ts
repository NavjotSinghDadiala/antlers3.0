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

export interface InvalidationResult {
  ok: boolean;
  attempts: number;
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates an isolated per-instance public cache coordinator backed by shared Redis L2
 * with atomic Lua cryptographic generation nonces and failed-invalidation self-healing.
 *
 * Guarantees (when Redis coordination is reachable):
 * 1. Cross-instance immediate invalidation: NO local L1 cache; `LUA_INVALIDATE`
 *    atomically rotates `${key}:gen` to a fresh 128-bit nonce and deletes `${key}`.
 * 2. Eviction-proof & race-proof conditional publish: `LUA_CONDITIONAL_SET` requires
 *    `${key}:gen` to EXIST and match the exact pre-load nonce.
 * 3. Failed-invalidation fail-safe & automatic self-healing:
 *    - `invalidatePublicCache` retries once on transient failure and returns `{ ok, attempts }`.
 *    - If Redis invalidation still fails, the key is marked in `pendingInvalidations`.
 *    - Subsequent reads on that instance NEVER serve the potentially stale Redis value;
 *      they first retry `LUA_INVALIDATE` to purge Redis for ALL instances, and once
 *      purged, repopulate Redis with fresh origin data and resume normal caching.
 * 4. Per-instance single-flight coalescing (`inFlight`) + strict fail-open on Redis errors.
 *
 * NEVER use for auth sessions, RBAC roles, or private user data.
 */
export function createPublicCacheManager(
  getClient: () => PublicCacheRedisLike | null,
  options?: { retryDelayMs?: number }
) {
  const retryDelayMs = options?.retryDelayMs ?? 25;
  const inFlight = new Map<string, Promise<unknown>>();
  const localEpoch = new Map<string, number>();
  const pendingInvalidations = new Set<string>();

  async function tryRedisInvalidate(
    client: PublicCacheRedisLike,
    key: string
  ): Promise<boolean> {
    try {
      await client.eval<string>(
        LUA_INVALIDATE,
        [key, genKeyFor(key)],
        [newGenerationNonce()]
      );
      return true;
    } catch {
      return false;
    }
  }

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

      // Fail-safe: if a prior invalidation failed on this key, NEVER trust cached Redis
      // data. Attempt to self-heal Redis first; if Redis is still failing, bypass Redis
      // completely and serve fresh origin data without publishing unversioned state.
      if (pendingInvalidations.has(key)) {
        if (!client) {
          pendingInvalidations.delete(key);
          return loader();
        }
        const healed = await tryRedisInvalidate(client, key);
        if (!healed) {
          logger.warn(
            "Bypassing Redis public cache while pending invalidation awaits recovery",
            { key }
          );
          return loader();
        }
        pendingInvalidations.delete(key);
      }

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

      // Publish ONLY if Redis generation nonce was observed cleanly, no pending
      // invalidation is active, and neither local nor distributed generation changed.
      if (
        client &&
        distributedStartGen !== null &&
        !pendingInvalidations.has(key) &&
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

  async function invalidatePublicCache(key: string): Promise<InvalidationResult> {
    localEpoch.set(key, (localEpoch.get(key) ?? 0) + 1);
    inFlight.delete(key);

    const client = getClient();
    if (!client) {
      pendingInvalidations.delete(key);
      return { ok: true, attempts: 0 };
    }

    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const ok = await tryRedisInvalidate(client, key);
      if (ok) {
        pendingInvalidations.delete(key);
        return { ok: true, attempts: attempt };
      }
      if (attempt < maxAttempts && retryDelayMs > 0) {
        await sleep(retryDelayMs);
      }
    }

    // Both attempts failed: mark key for local bypass + automatic self-healing purge
    // on the next read once Redis recovers.
    pendingInvalidations.add(key);
    logger.error(
      "Redis cache invalidation failed after retry; key marked for bypass and self-healing",
      { key }
    );
    return { ok: false, attempts: maxAttempts };
  }

  return {
    getOrSetPublicCache,
    invalidatePublicCache,
    _getInFlightSize: () => inFlight.size,
    _hasPendingInvalidation: (key: string) => pendingInvalidations.has(key),
  };
}

const defaultManager = createPublicCacheManager(getDefaultRedisClient);

export const getOrSetPublicCache = defaultManager.getOrSetPublicCache;
export const invalidatePublicCache = defaultManager.invalidatePublicCache;
