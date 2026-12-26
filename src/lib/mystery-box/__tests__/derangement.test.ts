import { describe, expect, it } from "vitest";
import {
  computePoolSnapshotHash,
  generateAnonymousCode,
  generateSecureDerangement,
  validateDerangement,
  type EligibleEntry,
} from "@/lib/mystery-box/derangement.server";

function makeEntries(n: number): EligibleEntry[] {
  return Array.from({ length: n }, (_, i) => ({
    uid: `user_${i + 1}`,
    contributionId: `contrib_${i + 1}`,
  }));
}

describe("Mystery Box CSPRNG Derangement Engine", () => {
  it("rejects fewer than 2 eligible participants", () => {
    expect(() => generateSecureDerangement([])).toThrow(/at least 2/i);
    expect(() => generateSecureDerangement(makeEntries(1))).toThrow(/at least 2/i);
  });

  it("rejects duplicate participants or duplicate contributions", () => {
    expect(() =>
      generateSecureDerangement([
        { uid: "u1", contributionId: "c1" },
        { uid: "u1", contributionId: "c2" },
      ])
    ).toThrow(/duplicate participant/i);

    expect(() =>
      generateSecureDerangement([
        { uid: "u1", contributionId: "c1" },
        { uid: "u2", contributionId: "c1" },
      ])
    ).toThrow(/duplicate contribution/i);
  });

  it.each([2, 3, 4, 5, 11, 20, 200])(
    "produces a valid zero-self-assignment bijection for N=%i",
    (n) => {
      const entries = makeEntries(n);
      const assignments = generateSecureDerangement(entries);

      expect(assignments).toHaveLength(n);
      expect(() => validateDerangement(entries, assignments)).not.toThrow();

      const recipients = new Set(assignments.map((a) => a.recipientUid));
      const contributors = new Set(assignments.map((a) => a.contributorUid));
      const contributions = new Set(assignments.map((a) => a.contributionId));
      const codes = new Set(assignments.map((a) => a.anonymousCode));

      expect(recipients.size).toBe(n);
      expect(contributors.size).toBe(n);
      expect(contributions.size).toBe(n);
      expect(codes.size).toBe(n);

      for (const a of assignments) {
        expect(a.recipientUid).not.toBe(a.contributorUid);
        // Ensure opaque anonymous code never embeds UID or contribution ID
        expect(a.anonymousCode).toMatch(/^MB-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
        expect(a.anonymousCode).not.toContain(a.contributorUid);
        expect(a.anonymousCode).not.toContain(a.recipientUid);
      }
    }
  );

  it("never produces a self-assignment across 100 repeated runs for N=3", () => {
    const entries = makeEntries(3);
    for (let run = 0; run < 100; run++) {
      const assignments = generateSecureDerangement(entries);
      for (const a of assignments) {
        expect(a.recipientUid).not.toBe(a.contributorUid);
      }
    }
  });

  it("validator rejects tampered self-assignment or missing participant", () => {
    const entries = makeEntries(3);
    const valid = generateSecureDerangement(entries);

    const tampered = valid.map((a, idx) =>
      idx === 0 ? { ...a, contributorUid: a.recipientUid } : a
    );
    expect(() => validateDerangement(entries, tampered)).toThrow(/self-assignment/i);

    expect(() => validateDerangement(entries, valid.slice(0, 2))).toThrow(
      /mismatch/i
    );
  });

  it("generates unique opaque anonymous codes", () => {
    const used = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const code = generateAnonymousCode(used);
      expect(code).toMatch(/^MB-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
    }
    expect(used.size).toBe(50);
  });

  it("computes an order-independent SHA-256 pool snapshot hash", () => {
    const a = makeEntries(5);
    const b = [...a].reverse();
    const hashA = computePoolSnapshotHash(a);
    const hashB = computePoolSnapshotHash(b);
    expect(hashA).toBe(hashB);
    expect(hashA).toMatch(/^[a-f0-9]{64}$/);
  });
});
