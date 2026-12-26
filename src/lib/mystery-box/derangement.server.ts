import { createHash, randomBytes, randomInt } from "crypto";

export interface EligibleEntry {
  uid: string;
  contributionId: string;
}

export interface DerangementAssignment {
  recipientUid: string;
  contributorUid: string;
  contributionId: string;
  anonymousCode: string;
}

export const DERANGEMENT_ALGORITHM_VERSION = "uniform-fisher-yates-csprng-v2";

/**
 * Generates an opaque anonymous item code (e.g. "MB-7K9P2Q") using crypto.randomBytes.
 * Contains zero UID, email, name, or sequence information.
 */
export function generateAnonymousCode(usedCodes: Set<string>): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  for (let attempt = 0; attempt < 50; attempt++) {
    const bytes = randomBytes(6);
    let code = "MB-";
    for (let i = 0; i < 6; i++) {
      code += alphabet[bytes[i] % alphabet.length];
    }
    if (!usedCodes.has(code)) {
      usedCodes.add(code);
      return code;
    }
  }
  throw new Error("Failed to generate unique anonymous code.");
}

/**
 * Computes a deterministic SHA-256 snapshot hash of the locked eligible pool
 * for auditability and tamper detection.
 */
export function computePoolSnapshotHash(entries: EligibleEntry[]): string {
  const canonical = [...entries]
    .sort((a, b) => a.uid.localeCompare(b.uid))
    .map((e) => `${e.uid}:${e.contributionId}`)
    .join("|");
  return createHash("sha256").update(canonical).digest("hex");
}

/**
 * Cryptographically secure uniformly random derangement generator using
 * Fisher-Yates shuffle powered by Node's `crypto.randomInt` with rejection sampling
 * over all !N derangements (no single-cycle bias for N >= 4).
 *
 * Probability of a valid derangement on each draw is ~1/e (~36.79%) for all N >= 2,
 * giving E[attempts] ~= 2.718 regardless of N. A Sattolo fallback is retained only
 * if 128 consecutive draws fail (probability < 10^-25) to guarantee bounded termination.
 *
 * Mathematical guarantees for any N >= 2:
 * - Uniformly random across ALL !N derangements (both single-cycle and multi-cycle).
 * - Every participant receives exactly 1 item contributed by someone else.
 * - Every approved contribution is assigned exactly once.
 * - Zero self-assignments (no fixed points).
 */
export function generateSecureDerangement(
  entries: EligibleEntry[]
): DerangementAssignment[] {
  if (entries.length < 2) {
    throw new Error("At least 2 eligible participants are required for allocation.");
  }

  // Deduplicate check
  const uidSet = new Set<string>();
  const contribSet = new Set<string>();
  for (const e of entries) {
    if (!e.uid || !e.contributionId) {
      throw new Error("Invalid eligible entry.");
    }
    if (uidSet.has(e.uid)) {
      throw new Error(`Duplicate participant detected: ${e.uid}`);
    }
    if (contribSet.has(e.contributionId)) {
      throw new Error(`Duplicate contribution detected: ${e.contributionId}`);
    }
    uidSet.add(e.uid);
    contribSet.add(e.contributionId);
  }

  // Uniform rejection sampling over all !N derangements using Fisher-Yates + crypto.randomInt
  const MAX_REJECTION_ATTEMPTS = 128;
  let shuffled: EligibleEntry[] | null = null;

  for (let attempt = 0; attempt < MAX_REJECTION_ATTEMPTS; attempt++) {
    const candidate = [...entries];
    let hasFixedPoint = false;
    for (let i = candidate.length - 1; i > 0; i--) {
      const j = randomInt(0, i + 1); // inclusive [0, i] for uniform Fisher-Yates
      const tmp = candidate[i];
      candidate[i] = candidate[j];
      candidate[j] = tmp;
      if (candidate[i].uid === entries[i].uid) {
        hasFixedPoint = true;
        break;
      }
    }
    if (!hasFixedPoint && candidate[0].uid !== entries[0].uid) {
      shuffled = candidate;
      break;
    }
  }

  // Guaranteed termination fallback (probability of reaching here < 10^-25)
  if (!shuffled) {
    shuffled = [...entries];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = randomInt(0, i);
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }
  }

  const usedCodes = new Set<string>();
  const assignments: DerangementAssignment[] = entries.map((recipient, idx) => {
    const donor = shuffled[idx];
    return {
      recipientUid: recipient.uid,
      contributorUid: donor.uid,
      contributionId: donor.contributionId,
      anonymousCode: generateAnonymousCode(usedCodes),
    };
  });

  validateDerangement(entries, assignments);
  return assignments;
}

/**
 * Strict post-generation validator verifying all mathematical derangement invariants.
 */
export function validateDerangement(
  entries: EligibleEntry[],
  assignments: DerangementAssignment[]
): void {
  const n = entries.length;
  if (n < 2) {
    throw new Error("Minimum 2 eligible participants required.");
  }
  if (assignments.length !== n) {
    throw new Error(`Assignment count mismatch: expected ${n}, got ${assignments.length}`);
  }

  const expectedUids = new Set(entries.map((e) => e.uid));
  const expectedContribs = new Set(entries.map((e) => e.contributionId));
  const seenRecipients = new Set<string>();
  const seenContributors = new Set<string>();
  const seenContribs = new Set<string>();
  const seenCodes = new Set<string>();

  for (const a of assignments) {
    if (a.recipientUid === a.contributorUid) {
      throw new Error(`Self-assignment detected for participant ${a.recipientUid}`);
    }
    if (!expectedUids.has(a.recipientUid) || !expectedUids.has(a.contributorUid)) {
      throw new Error("Assignment references an ineligible participant.");
    }
    if (!expectedContribs.has(a.contributionId)) {
      throw new Error("Assignment references an ineligible contribution.");
    }
    if (seenRecipients.has(a.recipientUid)) {
      throw new Error(`Duplicate recipient assignment: ${a.recipientUid}`);
    }
    if (seenContributors.has(a.contributorUid)) {
      throw new Error(`Duplicate contributor assignment: ${a.contributorUid}`);
    }
    if (seenContribs.has(a.contributionId)) {
      throw new Error(`Duplicate contribution assignment: ${a.contributionId}`);
    }
    if (!a.anonymousCode || seenCodes.has(a.anonymousCode)) {
      throw new Error("Duplicate or missing anonymous code.");
    }
    seenRecipients.add(a.recipientUid);
    seenContributors.add(a.contributorUid);
    seenContribs.add(a.contributionId);
    seenCodes.add(a.anonymousCode);
  }
}
