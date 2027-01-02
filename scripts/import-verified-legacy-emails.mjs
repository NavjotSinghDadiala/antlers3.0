#!/usr/bin/env node
/**
 * Antlers 3.0 — Verified Email-Only Legacy User Import
 *
 * Strictly extracts ONLY normalized email addresses from the legacy `user` table
 * in the Hostinger MySQL CSV export where `overall_verified` is true (`"1"` / `"true"`).
 *
 * NEVER imports names, usernames, passwords, phone numbers, roles, legacy IDs,
 * historical timestamps, or any other legacy tables.
 *
 * Usage:
 *   node scripts/import-verified-legacy-emails.mjs --dry-run
 *   node scripts/import-verified-legacy-emails.mjs --execute
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const DEFAULT_CSV_PATH =
  "D:/antler/antlers2.0/frontend/u862294565_antlers (1).csv";
const USER_TABLE_HEADER =
  '"id","username","password","email","contact_number","role","created_at","overall_verified"';
const EXPECTED_VERIFIED_COUNT = 107;
const IMPORT_BATCH_ID = "antlers2_verified_emails_v1";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Minimal RFC-4180 CSV line parser supporting quoted fields and escaped quotes ("").
 */
function parseCsvLine(line) {
  const fields = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function isOverallVerifiedTrue(raw) {
  const normalized = String(raw ?? "").trim().toLowerCase();
  return normalized === "1" || normalized === "true";
}

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function initAdminFirestore() {
  const cwd = process.cwd();
  loadEnvFile(path.join(cwd, ".env.local"));
  loadEnvFile(path.join(cwd, ".env"));

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Missing Firebase Admin credentials (FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, FIREBASE_ADMIN_PRIVATE_KEY)."
    );
  }

  if (getApps().length === 0) {
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  }

  return { db: getFirestore(), projectId };
}

function parseUserTable(csvPath) {
  const raw = fs.readFileSync(csvPath, "utf8");
  const lines = raw.split(/\r?\n/);

  const headerIndex = lines.findIndex((l) => l.trim() === USER_TABLE_HEADER);
  if (headerIndex === -1) {
    throw new Error("Could not locate legacy user table header in CSV.");
  }

  const headerCols = parseCsvLine(lines[headerIndex].trim());
  const emailColIdx = headerCols.indexOf("email");
  const verifiedColIdx = headerCols.indexOf("overall_verified");

  if (emailColIdx === -1 || verifiedColIdx === -1) {
    throw new Error("Missing expected email or overall_verified column.");
  }

  const rawVerifiedValueCounts = {};
  let totalUserRecords = 0;
  let verifiedRecordsCount = 0;
  let unverifiedRecordsCount = 0;
  let missingOrInvalidVerifiedEmails = 0;
  let duplicateNormalizedVerifiedEmails = 0;

  const seenVerifiedEmails = new Set();
  const uniqueEligibleEmails = [];

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;

    const cols = parseCsvLine(line);
    // Stop cleanly if another table header starts
    if (cols[0] === "id" && cols.length !== headerCols.length) break;
    if (cols.length !== headerCols.length) {
      throw new Error(
        `Unexpected column count (${cols.length} vs ${headerCols.length}) at CSV line ${i + 1}.`
      );
    }

    totalUserRecords++;
    // Immediately discard all fields except email and overall_verified
    const rawEmail = cols[emailColIdx];
    const rawVerified = cols[verifiedColIdx];

    const vKey = String(rawVerified ?? "").trim();
    rawVerifiedValueCounts[vKey] = (rawVerifiedValueCounts[vKey] ?? 0) + 1;

    if (!isOverallVerifiedTrue(rawVerified)) {
      unverifiedRecordsCount++;
      continue;
    }

    verifiedRecordsCount++;
    const normalizedEmail = String(rawEmail ?? "").trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      missingOrInvalidVerifiedEmails++;
      continue;
    }

    if (seenVerifiedEmails.has(normalizedEmail)) {
      duplicateNormalizedVerifiedEmails++;
      continue;
    }

    seenVerifiedEmails.add(normalizedEmail);
    uniqueEligibleEmails.push(normalizedEmail);
  }

  return {
    csvPath,
    headerLineNumber: headerIndex + 1,
    headerColumns: headerCols,
    emailColumnIndex: emailColIdx,
    overallVerifiedColumnIndex: verifiedColIdx,
    rawVerifiedValueCounts,
    totalUserRecords,
    verifiedRecordsCount,
    unverifiedRecordsCount,
    missingOrInvalidVerifiedEmails,
    duplicateNormalizedVerifiedEmails,
    uniqueEligibleCount: uniqueEligibleEmails.length,
    expectedCountConfirmed:
      uniqueEligibleEmails.length === EXPECTED_VERIFIED_COUNT,
    uniqueEligibleEmails,
  };
}

function deterministicDocId(emailLower) {
  const hash = crypto
    .createHash("sha256")
    .update(emailLower)
    .digest("hex")
    .slice(0, 24);
  return `legacy_email_${hash}`;
}

async function run() {
  const args = new Set(process.argv.slice(2));
  const execute = args.has("--execute");
  const csvPath = DEFAULT_CSV_PATH;

  const audit = parseUserTable(csvPath);

  const report = {
    mode: execute ? "EXECUTE" : "DRY_RUN",
    sourceFile: audit.csvPath,
    sourceTable: "user",
    headerLineNumber: audit.headerLineNumber,
    overallVerifiedRepresentations: audit.rawVerifiedValueCounts,
    totalSourceUserRecords: audit.totalUserRecords,
    verifiedRecordsTrue: audit.verifiedRecordsCount,
    unverifiedRecordsExcluded: audit.unverifiedRecordsCount,
    missingOrInvalidVerifiedEmails: audit.missingOrInvalidVerifiedEmails,
    duplicateNormalizedEmails: audit.duplicateNormalizedVerifiedEmails,
    uniqueEligibleEmailCount: audit.uniqueEligibleCount,
    expectedCount: EXPECTED_VERIFIED_COUNT,
    expectedCountConfirmed: audit.expectedCountConfirmed,
  };

  if (!execute) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  if (!audit.expectedCountConfirmed) {
    console.error(
      JSON.stringify(
        {
          ...report,
          aborted: true,
          reason: `Unique eligible verified email count (${audit.uniqueEligibleCount}) does not match expected count (${EXPECTED_VERIFIED_COUNT}). Aborting without writing.`,
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  const { db, projectId } = initAdminFirestore();
  const usersBeforeSnap = await db.collection("users").get();
  const legacyBeforeSnap = await db.collection("legacyUsers").get();

  const existingByEmail = new Map();
  for (const doc of legacyBeforeSnap.docs) {
    const emailLower = String(doc.data().emailLower ?? "").trim().toLowerCase();
    if (emailLower) {
      existingByEmail.set(emailLower, doc.id);
    }
  }

  const now = new Date().toISOString();
  let newlyImported = 0;
  let skippedExisting = 0;

  for (const emailLower of audit.uniqueEligibleEmails) {
    if (existingByEmail.has(emailLower)) {
      skippedExisting++;
      continue;
    }

    const docId = deterministicDocId(emailLower);
    const ref = db.collection("legacyUsers").doc(docId);

    try {
      await ref.create({
        emailLower,
        migrationStatus: "PENDING_GOOGLE_LINK",
        source: "hostinger_mysql_verified_email_only",
        importBatchId: IMPORT_BATCH_ID,
        importedAt: now,
      });
      newlyImported++;
    } catch (err) {
      // Code 6 = ALREADY_EXISTS in Firestore gRPC
      if (err && (err.code === 6 || String(err.message).includes("ALREADY_EXISTS"))) {
        skippedExisting++;
      } else {
        throw err;
      }
    }
  }

  // Post-import verification
  const usersAfterSnap = await db.collection("users").get();
  const legacyAfterSnap = await db.collection("legacyUsers").get();

  const forbiddenFields = [
    "username",
    "name",
    "displayName",
    "password",
    "passwordHash",
    "contactNumber",
    "contact_number",
    "phone",
    "role",
    "permissions",
    "legacyUserId",
    "legacyId",
    "created_at",
    "verifiedAt",
  ];

  let docsWithForbiddenFields = 0;
  const importedDocEmails = new Set();
  for (const doc of legacyAfterSnap.docs) {
    const data = doc.data();
    if (data.importBatchId === IMPORT_BATCH_ID) {
      const keys = Object.keys(data);
      if (keys.some((k) => forbiddenFields.includes(k))) {
        docsWithForbiddenFields++;
      }
      if (typeof data.emailLower === "string") {
        importedDocEmails.add(data.emailLower);
      }
    }
  }

  const eligibleSet = new Set(audit.uniqueEligibleEmails);
  let unverifiedLeakedCount = 0;
  for (const email of importedDocEmails) {
    if (!eligibleSet.has(email)) {
      unverifiedLeakedCount++;
    }
  }

  console.log(
    JSON.stringify(
      {
        ...report,
        firebaseProjectId: projectId,
        destinationCollection: "legacyUsers",
        newlyImported,
        skippedExisting,
        totalLegacyUsersBefore: legacyBeforeSnap.size,
        totalLegacyUsersAfter: legacyAfterSnap.size,
        batchUniqueEmailsVerifiedInFirestore: importedDocEmails.size,
        docsWithForbiddenFields,
        unverifiedLeakedCount,
        usersCollectionCountBefore: usersBeforeSnap.size,
        usersCollectionCountAfter: usersAfterSnap.size,
        usersCollectionUntouched: usersBeforeSnap.size === usersAfterSnap.size,
      },
      null,
      2
    )
  );
}

run().catch((err) => {
  console.error("Import failed:", err?.message || err);
  process.exit(1);
});
