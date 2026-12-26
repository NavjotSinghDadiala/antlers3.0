import { redirect } from "next/navigation";
import { AdminMysteryBoxClient } from "@/components/admin/AdminMysteryBoxClient";
import { isAllowlistedAdminEmail } from "@/lib/auth/admin-allowlist.server";
import { getServerSession } from "@/lib/auth/session";
import { getAdminDb } from "@/lib/firebase/admin";
import { mapRoundDoc } from "@/lib/mystery-box/rounds.server";
import type { MysteryBoxRound } from "@/types/mystery-box";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mystery Box Admin Console",
  robots: { index: false, follow: false },
};

export default async function AdminMysteryBoxPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/signin?returnTo=%2Fadmin%2Fmystery-box");
  }

  if (!session.isAdmin || !isAllowlistedAdminEmail(session.email)) {
    redirect("/dashboard");
  }

  let initialRounds: MysteryBoxRound[] = [];
  try {
    const db = getAdminDb();
    const snap = await db
      .collection("mysteryBoxRounds")
      .orderBy("createdAt", "desc")
      .limit(30)
      .get();
    initialRounds = snap.docs.map((doc) => mapRoundDoc(doc.id, doc.data()));
  } catch {
    initialRounds = [];
  }

  return (
    <AdminMysteryBoxClient
      initialRounds={initialRounds}
      adminEmail={session.email}
    />
  );
}
