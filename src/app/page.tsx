import Link from "next/link";
import { Footer } from "@/components/site/footer";
import { Hero } from "@/components/site/hero";
import { HeroGoalForm } from "@/components/site/hero-goal-form";
import { Nav } from "@/components/site/nav";
import { InstallPopup } from "@/components/pwa/install-popup";
import {
  Faq,
  Modes,
  Reminders,
  ThreeSteps,
  Timeline,
  YearSection,
  YourWay,
} from "@/components/site/sections";

export default function Home() {
  return (
    <>
      <Nav variant="main" />
      <InstallPopup />
      <main>
        <Hero>
          <HeroGoalForm />
        </Hero>
        <YearSection />
        <ThreeSteps />
        <YourWay cta={{ href: "/signup", label: "Add a goal" }} />
        <Reminders />
        <Modes />
        <Timeline />
        <Faq />
      </main>
      <Footer>
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <h2 className="text-[40px] leading-[44px] font-semibold tracking-[-0.073em] md:text-[56px] md:leading-[60px]">
            Add your first goal.
          </h2>
          <Link
            href="/signup"
            className="flex h-[46px] w-fit items-center rounded-full bg-paper px-6 text-lg tracking-[-0.025em] text-ink transition-opacity hover:opacity-85"
          >
            Sign up
          </Link>
        </div>
      </Footer>
    </>
  );
}
