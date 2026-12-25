import type { Metadata } from "next";
import { HomePageView } from "@/components/home/HomePageView";
import { getPublicApprovedItems } from "@/lib/items/public-items.server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Home",
  description:
    "Discover Antlers — the community driven sharing platform. Browse available items to borrow, lend, or swap.",
};

export default async function HomePage() {
  const { items, status, errorMessage } = await getPublicApprovedItems();

  return (
    <HomePageView
      initialItems={items}
      dataStatus={status}
      errorMessage={errorMessage}
    />
  );
}
