import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, MapPin, Pencil, Tag, User } from "lucide-react";
import { BorrowRequestForm } from "@/components/items/BorrowRequestForm";
import { SwapProposalForm } from "@/components/swaps/SwapProposalForm";
import { getServerSession } from "@/lib/auth/session";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  if (!isFirebaseAdminConfigured()) {
    return { title: "Listing", robots: { index: false, follow: false } };
  }

  const { id } = await params;
  const snap = await getAdminDb()
    .collection("items")
    .doc(id)
    .get()
    .catch(() => null);

  if (!snap || !snap.exists) {
    return { title: "Listing Not Found", robots: { index: false, follow: false } };
  }

  const d = snap.data() ?? {};
  const status = String(d.status ?? "PENDING").toUpperCase();
  if (status !== "APPROVED") {
    return { title: "Private Listing", robots: { index: false, follow: false } };
  }

  const title = String(d.name ?? "Community Item");
  const description = String(
    d.description ?? "Community-shared item on Antlers."
  ).slice(0, 160);
  const firstImage = Array.isArray(d.images)
    ? (d.images as Array<{ secureUrl?: string }>)[0]?.secureUrl
    : typeof d.imageUrl === "string"
      ? d.imageUrl
      : undefined;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | Antlers`,
      description,
      images: firstImage ? [{ url: firstImage, alt: title }] : undefined,
    },
  };
}

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isFirebaseAdminConfigured()) {
    notFound();
  }

  const { id } = await params;
  const [session, snap] = await Promise.all([
    getServerSession(),
    getAdminDb().collection("items").doc(id).get(),
  ]);

  if (!snap.exists) {
    notFound();
  }

  const d = snap.data() ?? {};
  const isOwner = Boolean(session && d.ownerId === session.uid);
  const isAdmin = Boolean(session?.isAdmin);
  const status = String(d.status ?? "PENDING").toUpperCase();

  // Unapproved listings are strictly private to owner and allowlisted admins
  if (status !== "APPROVED" && !isOwner && !isAdmin) {
    notFound();
  }

  const images: string[] = Array.isArray(d.images)
    ? (d.images as Array<{ secureUrl?: string }>)
        .map((i) => i.secureUrl)
        .filter((u): u is string => Boolean(u))
    : typeof d.imageUrl === "string" && d.imageUrl
      ? [d.imageUrl]
      : [];

  const isAvailable = typeof d.isAvailable === "boolean" ? d.isAvailable : true;

  // Fetch signed-in non-owner's eligible approved available items for Swap Proposal
  let eligibleUserItems: Array<{ id: string; name: string }> = [];
  if (session && !isOwner && status === "APPROVED" && isAvailable) {
    const mySnap = await getAdminDb()
      .collection("items")
      .where("ownerId", "==", session.uid)
      .limit(30)
      .get()
      .catch(() => null);
    eligibleUserItems = (mySnap?.docs ?? [])
      .filter((doc) => {
        const md = doc.data();
        return md.status === "APPROVED" && md.isAvailable !== false;
      })
      .map((doc) => ({ id: doc.id, name: String(doc.data().name ?? "Item") }));
  }

  return (
    <div className="antlers-workspace min-h-dvh text-[#29332D] dark:text-[#faf6f1]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-10">
        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5d615c] hover:text-[#1a1d1a]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Discover</span>
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Image Gallery */}
          <div className="space-y-3 lg:col-span-7">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#e5dfd4] bg-white shadow-xs">
              {images[0] ? (
                <Image
                  src={images[0]}
                  alt={String(d.name ?? "Item")}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#ece6dc] text-sm text-[#8a867e]">
                  No photograph uploaded
                </div>
              )}
            </div>

            {images.length > 1 ? (
              <div className="grid grid-cols-4 gap-3">
                {images.slice(1).map((url, idx) => (
                  <div
                    key={url}
                    className="relative aspect-square overflow-hidden rounded-xl border border-[#e5dfd4] bg-white"
                  >
                    <Image
                      src={url}
                      alt={`${String(d.name ?? "Item")} photo ${idx + 2}`}
                      fill
                      sizes="(max-width: 1024px) 25vw, 14vw"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Details & Request Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#e5dfd4] bg-white p-6 shadow-xs sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e7f0ea] px-3 py-1 text-xs font-semibold text-[#264734]">
                  {isAvailable ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <Clock className="h-3.5 w-3.5" />
                  )}
                  <span>{isAvailable ? "Available" : "Currently In Use"}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#dfd8cc] bg-[#faf8f4] px-3 py-1 text-xs font-semibold capitalize text-[#5d615c]">
                  <Tag className="h-3 w-3" />
                  <span>{String(d.category ?? "others").replace(/_/g, " ")}</span>
                </span>
                <span className="rounded-full bg-[#fcf3e6] px-2.5 py-1 text-xs font-semibold text-[#8f5b20]">
                  {String(d.listingType ?? "LEND")}
                </span>
              </div>

              <h1 className="mt-4 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#1a1d1a]">
                {String(d.name ?? "Shared Item")}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-[#5d615c]">
                {String(d.description ?? "")}
              </p>

              <dl className="mt-5 space-y-2 border-y border-[#efeae1] py-4 text-xs text-[#5d615c]">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#b57734]" />
                  <span>{String(d.location ?? "Community")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-[#2f523e]" />
                  <span>Shared by {String(d.ownerUsername ?? "Member")}</span>
                </div>
                {d.condition ? (
                  <div>
                    <strong>Condition:</strong> {String(d.condition)}
                  </div>
                ) : null}
                {d.maxDurationDays ? (
                  <div>
                    <strong>Suggested duration:</strong> up to{" "}
                    {String(d.maxDurationDays)} days
                  </div>
                ) : null}
              </dl>

              <div className="mt-6">
                {isOwner ? (
                  <div className="mb-3">
                    <Link
                      href={`/items/${encodeURIComponent(id)}/edit`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#dfd8cc] bg-[#faf8f4] px-4 py-2.5 text-xs font-semibold text-[#1a1d1a] transition hover:border-[#b57734]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit This Listing</span>
                    </Link>
                  </div>
                ) : null}
                <BorrowRequestForm
                  itemId={id}
                  itemName={String(d.name ?? "Item")}
                  isOwner={isOwner}
                  isAvailable={isAvailable}
                  isApproved={status === "APPROVED"}
                />
              </div>

              {session && !isOwner && status === "APPROVED" && isAvailable ? (
                <div className="mt-6 border-t border-[#efeae1] pt-6">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#b57734]">
                    Or Propose an Item-to-Item Swap
                  </p>
                  <SwapProposalForm
                    targetItemId={id}
                    eligibleUserItems={eligibleUserItems}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
