import type { Metadata } from "next";
import { HomePageView } from "@/components/home/HomePageView";

export const metadata: Metadata = {
  title: "Home",
  description:
    "Discover Antlers — the community driven sharing platform. Browse available items to borrow, lend, or swap.",
};

export default function HomePage() {
  return <HomePageView />;
}
