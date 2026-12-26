/**
 * Zero-Cost Firebase Spark-Compatible Manual Firestore Backup Script.
 *
 * Reads top-level Antlers collections via Firebase Admin SDK using local `.env`
 * and writes a timestamped JSON snapshot to `backups/` (Git-ignored).
 * Never mutates Firestore, never incurs GCS/Blaze billing, and never prints secrets.
 *
 * Usage (run manually by project owner when taking a periodic snapshot):
 *   node scripts/backup-firestore-free.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const COLLECTIONS = [
  "users",
  "items",
  "borrows",
  "swaps",
  "swapEvents",
  "notifications",
];

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m || process.env[m[1]]) continue;
    let val = m[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    process.env[m[1]] = val;
  }
}

loadDotEnv(path.resolve(process.cwd(), ".env"));

const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

if (!projectId || !clientEmail || !privateKey) {
  console.error("Missing FIREBASE_ADMIN_* credentials in .env");
  process.exit(1);
}

if (getApps().length === 0) {
  initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
    projectId,
  });
}

const db = getFirestore();
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outDir = path.resolve(process.cwd(), "backups", stamp);
fs.mkdirSync(outDir, { recursive: true });

for (const col of COLLECTIONS) {
  const snap = await db.collection(col).get();
  const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  fs.writeFileSync(
    path.join(outDir, `${col}.json`),
    JSON.stringify(docs, null, 2),
    "utf8"
  );
  console.log(`Backed up ${col}: ${docs.length} documents`);
}

console.log(`Snapshot saved locally to ${outDir} (Git-ignored).`);
