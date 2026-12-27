import Image from "next/image";
import type { ReactNode } from "react";

export function Hero({ children }: { children: ReactNode }) {
  return (
    <section className="relative isolate h-[620px] overflow-hidden bg-paper md:h-[680px]">
      {/* Photo starts behind the subtitle; its pale sky fades into the page. */}
      <div className="absolute inset-x-0 top-[300px] bottom-0 -z-10 md:top-[212px]">
        <Image
          src="/images/bgEnhanced.jpeg"
          alt=""
          fill
          preload
          sizes="100vw"
          className="object-cover object-top"
        />
        <div className="absolute inset-x-0 top-0 h-[200px] bg-linear-to-b from-paper via-paper/60 to-transparent" />
      </div>

      <div className="mx-auto mt-4 flex max-w-[680px] flex-col items-center px-5 pt-[42px] text-center md:pt-[77px]">
        <h1 className="text-[46px] leading-[48px] font-medium tracking-[-0.05em] [font-weight:480] md:text-[76px] md:leading-[78px]">
          Set your goals.
          <br />
          We&rsquo;ll check on you.
        </h1>
        <p className="mt-4 max-w-[540px] text-lg leading-7 tracking-[-0.005em] md:mt-[18px]">
          Pick your checkpoints, then talk through your progress with an AI that
          remembers what you said you&rsquo;d do.
        </p>
        <div className="mt-6 w-full md:mt-[24px]">{children}</div>
      </div>
    </section>
  );
}
