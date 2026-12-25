import { Redis } from "@upstash/redis";
import { AppError } from "@/lib/api/response";
import { isRedisConfigured } from "@/lib/integrations/redis";
import { logger } from "@/lib/logger";

let rateLimitClient: Redis | null = null;

function getClient(): Redis | null {
  if (!isRedisConfigured()) return null;
  if (!rateLimitClient) {
    rateLimitClient = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    });
  }
  return rateLimitClient;
}

/**
 * Lightweight, fail-open fixed-window rate limiter backed by Upstash Redis.
 * Only stores anonymous counter keys (`antlers3:rl:<scope>:<identifier>`).
 * Never stores PII, sessions, or auth state, and fails open if Redis is unreachable.
 */
export async function enforceRateLimit(options: {
  scope: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
}): Promise<void> {
  const client = getClient();
  if (!client) return;

  const key = `antlers3:rl:${options.scope}:${options.identifier}`;

  try {
    const count = await client.incr(key);
    if (count === 1) {
      await client.expire(key, options.windowSeconds);
    }

    if (count > options.limit) {
      throw new AppError(
        "Too many requests. Please wait a moment and try again.",
        429,
        "RATE_LIMIT_EXCEEDED"
      );
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.warn("Rate limiter unavailable; failing open", {
      scope: options.scope,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
