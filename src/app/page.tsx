import type { Metadata } from "next";
import { LandingPageView } from "@/components/landing/LandingPageView";

export const metadata: Metadata = {
  title: "Antlers — Where Everything Begins",
  description:
    "Discover Antlers — a community resource-sharing marketplace for lending, borrowing, donating, and swapping everyday items with neighbours.",
  alternates: {
    canonical: "/",
  },
};

export default function LandingPage() {
  return <LandingPageView />;
}
