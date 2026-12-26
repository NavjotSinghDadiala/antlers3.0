import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { logger } from "@/lib/logger";

export const CACHE_OUTBOX_COLLECTION = "_cacheInvalidationOutbox";

export interface PublicCacheOutbox {
  recordPending(key: string): Promise<number | null>;
  getPending(key: string): Promise<{ intentVersion: number } | null>;
  markCompleted(key: string, expectedVersion: number): Promise<boolean>;
}

export function outboxDocIdFor(cacheKey: string): string {
  return cacheKey.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
}

export interface PreparedOutboxIntent {
  ref: FirebaseFirestore.DocumentReference;
  cacheKey: string;
  nextVersion: number;
  completedVersion: number;
}

/**
 * Phase 1 (READ phase of a Firestore transaction — MUST run before any tx.set/update/delete):
 * Reads the current outbox doc for `cacheKey` and computes the next monotonic `intentVersion`.
 */
export async function prepareCacheInvalidationInTx(
  tx: FirebaseFirestore.Transaction,
  cacheKey: string
): Promise<PreparedOutboxIntent> {
  const db = getAdminDb();
  const ref = db.collection(CACHE_OUTBOX_COLLECTION).doc(outboxDocIdFor(cacheKey));
  const snap = await tx.get(ref);
  const prevVersion = snap.exists ? Number(snap.data()?.intentVersion ?? 0) : 0;
  const completedVersion = snap.exists ? Number(snap.data()?.completedVersion ?? 0) : 0;
  return {
    ref,
    cacheKey,
    nextVersion: prevVersion + 1,
    completedVersion,
  };
}

/**
 * Phase 2 (WRITE phase of a Firestore transaction — AFTER all tx.get calls):
 * Atomically writes the PENDING invalidation intent alongside the business mutation.
 * Returns the committed `intentVersion` to pass to `invalidatePublicCache(key, { expectedOutboxVersion })`.
 */
export function commitCacheInvalidationInTx(
  tx: FirebaseFirestore.Transaction,
  prepared: PreparedOutboxIntent,
  nowIso: string = new Date().toISOString()
): number {
  tx.set(prepared.ref, {
    cacheKey: prepared.cacheKey,
    intentVersion: prepared.nextVersion,
    status: "PENDING",
    completedVersion: prepared.completedVersion,
    updatedAt: nowIso,
  });
  return prepared.nextVersion;
}

/**
 * Convenience wrapper when the transaction has no subsequent reads after this call.
 */
export async function enqueueCacheInvalidationInTx(
  tx: FirebaseFirestore.Transaction,
  cacheKey: string
): Promise<number> {
  const prepared = await prepareCacheInvalidationInTx(tx, cacheKey);
  return commitCacheInvalidationInTx(tx, prepared);
}

/**
 * Firestore-backed durable invalidation outbox (Admin SDK only; covered by
 * default-deny in `firestore.rules` so clients can never read or write it).
 *
 * Uses compare-and-set (`intentVersion === expectedVersion`) in `markCompleted`
 * so an older invalidation worker can never mark a newer concurrent mutation's
 * invalidation intent as complete.
 */
export function createFirestoreCacheOutbox(): PublicCacheOutbox {
  return {
    async recordPending(key: string): Promise<number | null> {
      if (!isFirebaseAdminConfigured()) return null;
      try {
        const db = getAdminDb();
        const ref = db.collection(CACHE_OUTBOX_COLLECTION).doc(outboxDocIdFor(key));
        return await db.runTransaction(async (tx) => {
          const snap = await tx.get(ref);
          const prevVersion = snap.exists ? Number(snap.data()?.intentVersion ?? 0) : 0;
          const nextVersion = prevVersion + 1;
          const now = new Date().toISOString();
          tx.set(
            ref,
            {
              cacheKey: key,
              intentVersion: nextVersion,
              status: "PENDING",
              completedVersion: snap.exists
                ? Number(snap.data()?.completedVersion ?? 0)
                : 0,
              updatedAt: now,
            },
            { merge: true }
          );
          return nextVersion;
        });
      } catch (error) {
        logger.error("Failed to record durable cache invalidation outbox intent", {
          key,
          error: error instanceof Error ? error.message : String(error),
        });
        return null;
      }
    },

    async getPending(key: string): Promise<{ intentVersion: number } | null> {
      if (!isFirebaseAdminConfigured()) return null;
      try {
        const db = getAdminDb();
        const snap = await db
          .collection(CACHE_OUTBOX_COLLECTION)
          .doc(outboxDocIdFor(key))
          .get();
        if (!snap.exists) return null;
        const data = snap.data() ?? {};
        if (data.status !== "PENDING") return null;
        const intentVersion = Number(data.intentVersion ?? 0);
        if (intentVersion <= Number(data.completedVersion ?? 0)) return null;
        return { intentVersion };
      } catch (error) {
        logger.warn("Failed to read cache invalidation outbox (fail-open)", {
          key,
          error: error instanceof Error ? error.message : String(error),
        });
        return null;
      }
    },

    async markCompleted(key: string, expectedVersion: number): Promise<boolean> {
      if (!isFirebaseAdminConfigured()) return false;
      try {
        const db = getAdminDb();
        const ref = db.collection(CACHE_OUTBOX_COLLECTION).doc(outboxDocIdFor(key));
        return await db.runTransaction(async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists) return true;
          const data = snap.data() ?? {};
          const currentVersion = Number(data.intentVersion ?? 0);
          // Compare-and-set: never mark a newer concurrent mutation's intent complete!
          if (currentVersion !== expectedVersion) {
            return false;
          }
          const now = new Date().toISOString();
          tx.update(ref, {
            status: "COMPLETED",
            completedVersion: expectedVersion,
            completedAt: now,
            updatedAt: now,
          });
          return true;
        });
      } catch (error) {
        logger.warn("Failed to mark cache invalidation outbox complete", {
          key,
          expectedVersion,
          error: error instanceof Error ? error.message : String(error),
        });
        return false;
      }
    },
  };
}
