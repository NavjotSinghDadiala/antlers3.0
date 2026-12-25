import { LandingHero } from "@/components/landing/LandingHero";
import { PillarsSection } from "@/components/landing/PillarsSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { SwapSpotlightSection } from "@/components/landing/SwapSpotlightSection";
import { CommunityCtaSection } from "@/components/landing/CommunityCtaSection";

export default function HomePage() {
  return (
    <>
      <LandingHero />
      <PillarsSection />
      <HowItWorksSection />
      <SwapSpotlightSection />
      <CommunityCtaSection />
    </>
  );
}
