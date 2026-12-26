import { notFound, redirect } from "next/navigation";
import { BorrowThreadClient } from "@/components/borrows/BorrowThreadClient";
import { getServerSession } from "@/lib/auth/session";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Borrow Transaction",
  robots: { index: false, follow: false },
};

export default async function BorrowDetailPage({
  params,
}: {
  params: Promise<{ borrowId: string }>;
}) {
  const { borrowId } = await params;
  const session = await getServerSession();
  if (!session) {
    redirect(`/signin?returnTo=${encodeURIComponent(`/borrows/${borrowId}`)}`);
  }

  if (!isFirebaseAdminConfigured()) {
    notFound();
  }

  const db = getAdminDb();
  const snap = await db.collection("borrows").doc(borrowId).get();
  if (!snap.exists) {
    notFound();
  }

  const d = snap.data() ?? {};
  // Strictly enforce participant-only access
  if (d.borrowerId !== session.uid && d.lenderId !== session.uid) {
    redirect("/dashboard");
  }

  const msgSnap = await db
    .collection("borrows")
    .doc(borrowId)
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
    <BorrowThreadClient
      currentUid={session.uid}
      initialMessages={initialMessages}
      borrow={{
        id: snap.id,
        itemId: String(d.itemId ?? ""),
        itemName: String(d.itemName ?? "Shared Item"),
        status: String(d.status ?? "PENDING"),
        message: String(d.message ?? ""),
        borrowerId: String(d.borrowerId ?? ""),
        borrowerName: String(d.borrowerName ?? "Borrower"),
        lenderId: String(d.lenderId ?? ""),
        lenderName: String(d.lenderName ?? "Owner"),
        lenderConfirmedDelivery: Boolean(d.lenderConfirmedDelivery),
        lenderConfirmedDeliveryAt:
          typeof d.lenderConfirmedDeliveryAt === "string"
            ? d.lenderConfirmedDeliveryAt
            : undefined,
        borrowerConfirmedDelivery: Boolean(d.borrowerConfirmedDelivery),
        borrowerConfirmedDeliveryAt:
          typeof d.borrowerConfirmedDeliveryAt === "string"
            ? d.borrowerConfirmedDeliveryAt
            : undefined,
        lenderConfirmedReturn: Boolean(d.lenderConfirmedReturn),
        lenderConfirmedReturnAt:
          typeof d.lenderConfirmedReturnAt === "string"
            ? d.lenderConfirmedReturnAt
            : undefined,
        borrowerConfirmedReturn: Boolean(d.borrowerConfirmedReturn),
        borrowerConfirmedReturnAt:
          typeof d.borrowerConfirmedReturnAt === "string"
            ? d.borrowerConfirmedReturnAt
            : undefined,
        pickupLocation:
          typeof d.pickupLocation === "string" ? d.pickupLocation : undefined,
        durationDays:
          typeof d.durationDays === "number" ? d.durationDays : undefined,
      }}
    />
  );
}
