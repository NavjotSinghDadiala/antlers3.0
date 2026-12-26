import { randomBytes } from "crypto";
import { Redis } from "@upstash/redis";
import {
  createFirestoreCacheOutbox,
  type PublicCacheOutbox,
} from "@/lib/integrations/cache-outbox.server";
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
  outboxRecorded?: boolean;
}

const LUA_READ_WITH_GEN = `
local val = redis.call('GET', KEYS[1])
local gen = redis.call('GET', KEYS[2])
if not gen then
  gen = ARGV[1]
  redis.call('SET', KEYS[2], gen)
end
return { val, tostring(gen) }
`;

const LUA_CONDITIONAL_SET = `
local cur = redis.call('GET', KEYS[2])
if cur and tostring(cur) == tostring(ARGV[1]) then
  redis.call('SET', KEYS[1], ARGV[2], 'EX', tonumber(ARGV[3]))
  return 1
end
return 0
`;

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

export interface PublicCacheManagerOptions {
  retryDelayMs?: number;
  /** Durable shared outbox for cross-instance failed-invalidation recovery */
  outbox?: PublicCacheOutbox | null;
  /**
   * Minimum interval (ms) between periodic outbox checks per key on ordinary warm
   * cache hits so Firestore is NOT queried on every cache hit. Default: 5000 ms.
   */
  outboxPollIntervalMs?: number;
}

/**
 * Creates an isolated per-instance public cache coordinator backed by shared Redis L2
 * with atomic Lua 128-bit generation nonces and a durable cross-instance outbox.
 *
 * Guarantees (when Redis + Firestore outbox are reachable):
 * 1. Cross-instance immediate invalidation: NO local L1 cache; `LUA_INVALIDATE`
 *    atomically rotates `${key}:gen` to a fresh 128-bit nonce and deletes `${key}`.
 * 2. Eviction-proof & race-proof conditional publish: `LUA_CONDITIONAL_SET` requires
 *    `${key}:gen` to EXIST and match the exact pre-load nonce.
 * 3. Cross-instance durable failed-invalidation recovery:
 *    - `invalidatePublicCache` retries once on transient Redis failure.
 *    - If Redis invalidation still fails, records a durable `PENDING` intent in the
 *      shared outbox (`_cacheInvalidationOutbox`) with a monotonic `intentVersion`.
 *    - Any independent instance (Instance B) discovering the pending intent purges
 *      Redis via `LUA_INVALIDATE` and marks the outbox complete ONLY if `intentVersion`
 *      has not been superseded by a newer concurrent mutation.
 *    - Ordinary warm cache hits throttle outbox checks (`outboxPollIntervalMs`) so
 *      Firestore is not queried on every single cache hit.
 * 4. Per-instance single-flight coalescing (`inFlight`) + strict fail-open on errors.
 *
 * NEVER use for auth sessions, RBAC roles, or private user data.
 */
export function createPublicCacheManager(
  getClient: () => PublicCacheRedisLike | null,
  options?: PublicCacheManagerOptions
) {
  const retryDelayMs = options?.retryDelayMs ?? 25;
  const outbox = options?.outbox ?? null;
  const outboxPollIntervalMs = options?.outboxPollIntervalMs ?? 5000;

  const inFlight = new Map<string, Promise<unknown>>();
  const localEpoch = new Map<string, number>();
  const pendingInvalidations = new Set<string>();
  const lastOutboxCheckMs = new Map<string, number>();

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

  /**
   * Attempts to process a durable outbox pending invalidation for `key`.
   * Returns `true` if Redis is clean/healed (safe to use Redis), or `false` if
   * Redis invalidation failed (caller MUST bypass Redis and load from origin).
   */
  async function reconcilePendingInvalidation(
    client: PublicCacheRedisLike,
    key: string
  ): Promise<boolean> {
    const hasLocalPending = pendingInvalidations.has(key);
    const now = Date.now();
    const lastCheck = lastOutboxCheckMs.get(key) ?? 0;
    const shouldCheckOutbox =
      Boolean(outbox) &&
      (hasLocalPending || now - lastCheck >= outboxPollIntervalMs);

    let outboxIntent: { intentVersion: number } | null = null;
    if (shouldCheckOutbox && outbox) {
      lastOutboxCheckMs.set(key, now);
      try {
        outboxIntent = await outbox.getPending(key);
      } catch {
        outboxIntent = null;
      }
    }

    if (!hasLocalPending && !outboxIntent) {
      return true;
    }

    const healed = await tryRedisInvalidate(client, key);
    if (!healed) {
      logger.warn(
        "Bypassing Redis public cache while pending invalidation awaits recovery",
        { key }
      );
      return false;
    }

    pendingInvalidations.delete(key);
    if (outbox && outboxIntent) {
      await outbox.markCompleted(key, outboxIntent.intentVersion);
    }
    return true;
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

      if (client) {
        const redisClean = await reconcilePendingInvalidation(client, key);
        if (!redisClean) {
          return loader();
        }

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
      } else {
        pendingInvalidations.delete(key);
      }

      const fresh = await loader();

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

  async function invalidatePublicCache(
    key: string,
    opts?: { expectedOutboxVersion?: number }
  ): Promise<InvalidationResult> {
    localEpoch.set(key, (localEpoch.get(key) ?? 0) + 1);
    inFlight.delete(key);

    const expectedVersion = opts?.expectedOutboxVersion;
    const client = getClient();
    if (!client) {
      pendingInvalidations.delete(key);
      if (outbox && expectedVersion !== undefined) {
        await outbox.markCompleted(key, expectedVersion);
      }
      return { ok: true, attempts: 0, outboxRecorded: expectedVersion !== undefined };
    }

    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const ok = await tryRedisInvalidate(client, key);
      if (ok) {
        pendingInvalidations.delete(key);
        // Only mark the co-committed outbox intent complete AFTER Redis invalidation succeeds!
        if (outbox && expectedVersion !== undefined) {
          await outbox.markCompleted(key, expectedVersion);
        }
        return { ok: true, attempts: attempt, outboxRecorded: expectedVersion !== undefined };
      }
      if (attempt < maxAttempts && retryDelayMs > 0) {
        await sleep(retryDelayMs);
      }
    }

    pendingInvalidations.add(key);
    // If the route already co-committed the durable outbox intent atomically in its
    // Firestore transaction, keep that PENDING intent intact; otherwise record one now.
    let outboxRecorded = expectedVersion !== undefined;
    if (outbox && expectedVersion === undefined) {
      const version = await outbox.recordPending(key);
      outboxRecorded = version !== null;
    }

    logger.error(
      "Redis cache invalidation failed after retry; durable outbox intent remains PENDING",
      { key, outboxRecorded, expectedVersion }
    );
    return { ok: false, attempts: maxAttempts, outboxRecorded };
  }

  async function drainPendingOutbox(keys: string[]): Promise<number> {
    const client = getClient();
    if (!client || !outbox) return 0;
    let drained = 0;
    for (const key of keys) {
      const pending = await outbox.getPending(key);
      if (!pending) continue;
      const healed = await tryRedisInvalidate(client, key);
      if (healed) {
        pendingInvalidations.delete(key);
        const completed = await outbox.markCompleted(key, pending.intentVersion);
        if (completed) drained++;
      }
    }
    return drained;
  }

  return {
    getOrSetPublicCache,
    invalidatePublicCache,
    drainPendingOutbox,
    _getInFlightSize: () => inFlight.size,
    _hasPendingInvalidation: (key: string) => pendingInvalidations.has(key),
  };
}

const defaultManager = createPublicCacheManager(getDefaultRedisClient, {
  outbox: createFirestoreCacheOutbox(),
  outboxPollIntervalMs: 5000,
});

export const getOrSetPublicCache = defaultManager.getOrSetPublicCache;
export const invalidatePublicCache = defaultManager.invalidatePublicCache;
export const drainPendingOutbox = defaultManager.drainPendingOutbox;
