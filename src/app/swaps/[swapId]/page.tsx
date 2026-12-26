import { notFound, redirect } from "next/navigation";
import { SwapThreadClient } from "@/components/swaps/SwapThreadClient";
import { getServerSession } from "@/lib/auth/session";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Swap Proposal",
  robots: { index: false, follow: false },
};

export default async function SwapDetailPage({
  params,
}: {
  params: Promise<{ swapId: string }>;
}) {
  const { swapId } = await params;
  const session = await getServerSession();
  if (!session) {
    redirect(`/signin?returnTo=${encodeURIComponent(`/swaps/${swapId}`)}`);
  }

  if (!isFirebaseAdminConfigured()) {
    notFound();
  }

  const db = getAdminDb();
  const snap = await db.collection("swaps").doc(swapId).get();
  if (!snap.exists) notFound();

  const d = snap.data() ?? {};
  if (d.proposerId !== session.uid && d.recipientId !== session.uid) {
    redirect("/dashboard");
  }

  const msgSnap = await db
    .collection("swaps")
    .doc(swapId)
    .collection("messages")
    .orderBy("createdAt", "asc")
    .limit(100)
    .get();

  const initialMessages = msgSnap.docs.map((m) => {
    const md = m.data();
    return {
      id: m.id,
      senderId: String(md.senderId ?? ""),
      senderName: String(md.senderName ?? "Member"),
      text: String(md.text ?? ""),
      createdAt: String(md.createdAt ?? ""),
    };
  });

  return (
    <SwapThreadClient
      currentUid={session.uid}
      initialMessages={initialMessages}
      swap={{
        id: snap.id,
        status: String(d.status ?? "PENDING"),
        message: String(d.message ?? ""),
        proposerId: String(d.proposerId ?? ""),
        proposerName: String(d.proposerName ?? "Proposer"),
        recipientId: String(d.recipientId ?? ""),
        recipientName: String(d.recipientName ?? "Owner"),
        offeredItemId: String(d.offeredItemId ?? ""),
        offeredItemName: String(d.offeredItemName ?? "Offered Item"),
        offeredItemImage: String(d.offeredItemImage ?? ""),
        targetItemId: String(d.targetItemId ?? ""),
        targetItemName: String(d.targetItemName ?? "Target Item"),
        targetItemImage: String(d.targetItemImage ?? ""),
        proposerConfirmed: Boolean(d.proposerConfirmed),
        proposerConfirmedAt:
          typeof d.proposerConfirmedAt === "string"
            ? d.proposerConfirmedAt
            : undefined,
        recipientConfirmed: Boolean(d.recipientConfirmed),
        recipientConfirmedAt:
          typeof d.recipientConfirmedAt === "string"
            ? d.recipientConfirmedAt
            : undefined,
      }}
    />
  );
}
