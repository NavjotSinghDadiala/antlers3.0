import type { Metadata } from "next";
import { MysteryBoxLandingView } from "@/components/mystery-box/MysteryBoxLandingView";
import { getPublicMysteryBoxRounds } from "@/lib/mystery-box/rounds.server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mystery Box — Give a Little. Receive a Surprise.",
  description:
    "Join Antlers Mystery Box: contribute one approved item, enter a cryptographically fair random allocation, meet the community, and reveal your secret contributor.",
  alternates: {
    canonical: "/games/mystery-box",
  },
};

export default async function MysteryBoxLandingPage() {
  const rounds = await getPublicMysteryBoxRounds();
  return <MysteryBoxLandingView rounds={rounds} />;
}
