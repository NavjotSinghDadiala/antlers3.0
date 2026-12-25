import { notFound, redirect } from "next/navigation";
import { EditItemForm } from "@/components/items/EditItemForm";
import { getServerSession } from "@/lib/auth/session";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Edit Listing",
  robots: { index: false, follow: false },
};

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getServerSession();
  if (!session) {
    redirect(`/signin?returnTo=${encodeURIComponent(`/items/${id}/edit`)}`);
  }

  if (!isFirebaseAdminConfigured()) notFound();

  const snap = await getAdminDb().collection("items").doc(id).get();
  if (!snap.exists) notFound();

  const d = snap.data() ?? {};
  // Strictly owner-only edit page
  if (d.ownerId !== session.uid) {
    redirect("/dashboard");
  }

  const images = Array.isArray(d.images)
    ? (d.images as Array<{ secureUrl?: string; publicId?: string }>)
        .filter((i): i is { secureUrl: string; publicId: string } =>
          Boolean(i.secureUrl && i.publicId)
        )
    : [];

  return (
    <EditItemForm
      item={{
        id: snap.id,
        name: String(d.name ?? ""),
        description: String(d.description ?? ""),
        category: String(d.category ?? "others"),
        location: String(d.location ?? ""),
        condition: String(d.condition ?? ""),
        maxDurationDays:
          typeof d.maxDurationDays === "number" ? d.maxDurationDays : undefined,
        status: String(d.status ?? "PENDING"),
        isAvailable: typeof d.isAvailable === "boolean" ? d.isAvailable : true,
        images,
      }}
    />
  );
}
