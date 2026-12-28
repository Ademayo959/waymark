import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { CameraIcon } from "@/components/dashboard/icons";
import { Footer } from "@/components/site/footer";
import { Nav } from "@/components/site/nav";
import { WaitlistForm } from "@/components/site/waitlist-form";

export const metadata: Metadata = {
  title: "How it works",
  description: "From a note to a finished goal. Four steps, repeated through your year.",
};

const arial = "font-[Arial,Helvetica,sans-serif] tracking-normal [font-variation-settings:normal]";

function Step({
  n,
  title,
  body,
  image,
  imagePosition,
  imageSide,
  children,
}: {
  n: string;
  title: string;
  body: string;
  image: string;
  imagePosition: string;
  imageSide: "left" | "right";
  children: ReactNode;
}) {
  return (
    <li className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
      <div className={imageSide === "left" ? "md:order-1" : "md:order-2"}>
        <div className="relative flex aspect-[580/520] items-end justify-center overflow-hidden rounded-[20px] p-5 md:p-6">
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 768px) 580px, 100vw"
            className="object-cover"
            style={{ objectPosition: imagePosition }}
          />
          {/* Illustrative UI only; not interactive. */}
          <div
            aria-hidden="true"
            inert
            className="relative w-full max-w-[420px] rounded-[20px] bg-white p-[27px] shadow-[0_12px_40px_rgba(0,0,0,0.12)]"
          >
            {children}
          </div>
        </div>
      </div>
      <div className={imageSide === "left" ? "md:order-2" : "md:order-1"}>
        <p aria-hidden="true" className="text-[88px] leading-[80px] font-normal tracking-[-0.06em] text-[#cbcac3] md:text-[118px] md:leading-[100px]">
          {n}
        </p>
        <h2 className="mt-3 text-[38px] leading-[44px] font-semibold tracking-[-0.065em] md:text-[50px] md:leading-[56px]">
          <span className="sr-only">Step {Number(n)}: </span>
          {title}
        </h2>
        <p className="mt-[14px] max-w-[440px] text-lg leading-[29px] tracking-[-0.02em] text-muted">{body}</p>
      </div>
    </li>
  );
}

export default function HowItWorksPage() {
  return (
    <>
      <Nav variant="waitlist" />
      <main>
        <section className="bg-paper px-5 pt-20 pb-16 text-center md:pt-[100px] md:pb-[106px]">
          <h1 className="text-[52px] leading-[52px] font-medium tracking-[-0.065em] md:text-[112px] md:leading-[92px]">
            From a note
            <br />
            <span className="text-grey">to a finished goal.</span>
          </h1>
          <p className="mt-6 text-lg tracking-[-0.01em] md:mt-[30px]">Four steps, repeated through your year.</p>
        </section>

        <section aria-label="The four steps" className="bg-paper pb-20 md:pb-28">
          <ol className="mx-auto max-w-[1280px] space-y-20 px-5 md:space-y-28 md:px-14">
            <Step
              n="01"
              title="Add your goals"
              body="Type them or photograph your notes. Waymark drafts each goal, and nothing is saved until you confirm."
              image="/images/peakEnhanced.jpeg"
              imagePosition="50% 40%"
              imageSide="right"
            >
              <div className="flex h-[54px] items-center rounded-full bg-paper p-[5px] pl-5">
                <span className={`flex-1 text-[15px] text-placeholder ${arial}`}>This year, I want to…</span>
                <span className="mr-2 flex h-[42px] w-[42px] items-center justify-center rounded-full bg-white">
                  <CameraIcon width={17} height={17} />
                </span>
                <span className="flex h-[40px] items-center rounded-full bg-ink px-5 text-[14px] text-white">Add</span>
              </div>
              <p className="mt-[10px] rounded-[14px] bg-paper px-4 py-[13px] text-[17px] tracking-[-0.02em]">
                Draft found: <strong className="font-semibold">Finish my portfolio</strong>
              </p>
            </Step>

            <Step
              n="02"
              title="Schedule each one"
              body="Give every goal a date and time. Check in once, weekly or monthly."
              image="/images/bgEnhanced.jpeg"
              imagePosition="50% 60%"
              imageSide="left"
            >
              <p className="text-[17px] font-semibold tracking-[-0.03em]">Run 5 km</p>
              <div className="mt-[14px] flex gap-0.5">
                <span className={`flex h-[37px] items-center rounded-[8px] border border-[#d5d6d4] px-2.5 text-[14px] ${arial}`}>
                  04/01/2027
                </span>
                <span className={`flex h-[37px] items-center rounded-[8px] border border-[#d5d6d4] px-2.5 text-[14px] ${arial}`}>
                  07:00 AM
                </span>
              </div>
              <div className="mt-3 flex h-[35px] w-fit items-center rounded-full bg-paper p-[3px] text-[14px]">
                <span className="px-[13px]">Once</span>
                <span className="flex h-full items-center rounded-full bg-ink px-[13px] text-white">Weekly</span>
                <span className="px-[13px]">Monthly</span>
              </div>
            </Step>

            <Step
              n="03"
              title="Get reminded"
              body="We write 7 days before, 3 days before and on the day, by email."
              image="/images/deersEnhanced.jpeg"
              imagePosition="50% 35%"
              imageSide="right"
            >
              <ul className="space-y-[10px] text-[17px] tracking-[-0.02em]">
                <li className="rounded-[14px] bg-paper px-4 py-[13px]">
                  <strong className="font-semibold">In 7 days:</strong> your checkpoint is coming.
                </li>
                <li className="rounded-[14px] bg-paper px-4 py-[13px]">
                  <strong className="font-semibold">In 3 days:</strong> here are your goals.
                </li>
                <li className="rounded-[14px] bg-paper px-4 py-[13px]">
                  <strong className="font-semibold">Today:</strong> ready to check in?
                </li>
              </ul>
            </Step>

            <Step
              n="04"
              title="Talk it through"
              body="Done? Tick it. Not yet? Work out what got in the way, in Soft, Normal or Strict father mode."
              image="/images/bgTreeEnhanced.jpeg"
              imagePosition="50% 30%"
              imageSide="left"
            >
              <ul className="space-y-[10px] text-[17px] leading-[27px] tracking-[-0.02em]">
                <li className="rounded-[14px] bg-paper px-4 py-[13px]">Did you run this week?</li>
                <li className="rounded-[14px] bg-stone px-4 py-[13px]">Only once.</li>
                <li className="rounded-[14px] bg-paper px-4 py-[13px]">That&rsquo;s a start. What would make twice possible?</li>
              </ul>
            </Step>
          </ol>
        </section>

        <section className="relative isolate overflow-hidden bg-ink text-white">
          <Image
            src="/images/bgTreeEnhanced.jpeg"
            alt=""
            fill
            sizes="100vw"
            className="-z-10 object-cover object-[50%_70%]"
          />
          <div className="absolute inset-0 -z-10 bg-black/30" />
          <div className="flex min-h-[400px] flex-col items-center justify-center px-5 py-20 text-center md:min-h-[484px]">
            <h2 className="text-[36px] leading-[42px] font-semibold tracking-[-0.065em] md:text-[58px] md:leading-[64px]">
              Your first checkpoint starts with one goal.
            </h2>
            <Link
              href="/signup"
              className="mt-7 flex h-[38px] items-center rounded-full bg-paper px-5 text-[14px] tracking-[-0.01em] text-ink transition-opacity hover:opacity-85"
            >
              Sign up
            </Link>
          </div>
        </section>
      </main>
      <Footer>
        <div id="join" className="flex scroll-mt-8 flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <h2 className="text-[40px] leading-[44px] font-semibold tracking-[-0.073em] md:text-[56px] md:leading-[60px]">
            Be first to try it.
          </h2>
          <WaitlistForm />
        </div>
      </Footer>
    </>
  );
}
