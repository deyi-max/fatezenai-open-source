import type { Metadata } from "next";
import { Hero } from "@/components/landing/hero";
import { Faq, Features, FinalCta, TimingIntelligenceEngine } from "@/components/landing/homepage-sections";
import { LandingNavigation } from "@/components/landing/landing-navigation";
import { UseCases } from "@/components/landing/use-cases";
import { ValueProps } from "@/components/landing/value-props";
import { SiteFooter } from "@/components/navigation/site-footer";

export const metadata: Metadata = {
  title: "FateZen AI｜个性化行动时机助手",
  description: "结合个人结构与当天节律，帮助你理解今天更适合推进、观察、调整还是适度收敛。",
};

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--ds-color-background-canvas)] text-[var(--ds-color-text-primary)]">
      <LandingNavigation />
      <main>
        <Hero />
        <ValueProps />
        <UseCases />
        <Features />
        <TimingIntelligenceEngine />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
