import type { Metadata } from "next";
import { Footer } from "@/components/site/footer";
import { Hero } from "@/components/site/hero";
import { Nav } from "@/components/site/nav";
import {
  Faq,
  Modes,
  PrivacyStatement,
  Reminders,
  ThreeSteps,
} from "@/components/site/sections";
import { WaitlistForm } from "@/components/site/waitlist-form";

export const metadata: Metadata = {
  title: "Join the waitlist",
  description: "Join the Waymark waitlist. We'll email you when it's ready.",
};

export default function WaitlistPage() {
  return (
    <>
      <Nav variant="waitlist" />
      <main>
        <Hero>
          <a
            href="#join"
            className="inline-flex h-[46px] items-center rounded-full bg-ink px-6 text-lg font-medium tracking-[-0.03em] text-white transition-opacity hover:opacity-85"
          >
            Join the waitlist
          </a>
        </Hero>
        <ThreeSteps />
        <Reminders />
        <Modes />
        <PrivacyStatement />
        <Faq />
      </main>
      <Footer>
        <div
          id="join"
          className="flex scroll-mt-8 flex-col gap-6 md:flex-row md:items-center md:justify-between"
        >
          <h2 className="text-[40px] leading-[44px] font-semibold tracking-[-0.073em] md:text-[56px] md:leading-[60px]">
            Be first to try it.
          </h2>
          <WaitlistForm />
        </div>
      </Footer>
    </>
  );
}
