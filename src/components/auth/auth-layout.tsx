import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-paper md:grid-cols-[576px_1fr]">
      <main className="px-5 pt-[41px] pb-16 md:px-20">
        <Link href="/" aria-label="Waymark home" className="inline-block">
          <Image
            src="/brand/waymark-lockup-dark.png"
            alt="Waymark"
            width={2400}
            height={494}
            preload
            className="h-[27px] w-auto"
          />
        </Link>
        <div className="max-w-[400px]">
          <h1 className="mt-[60px] text-[44px] leading-[48px] font-semibold tracking-[-0.06em]">
            {title}
          </h1>
          <p className="mt-[10px] text-[17px] leading-6 tracking-[-0.02em] text-muted">
            {subtitle}
          </p>
          {children}
        </div>
      </main>
      <div className="hidden p-4 pl-0 md:block">
        <div className="relative h-full min-h-[600px] overflow-hidden rounded-[20px]">
          <Image
            src="/images/peakEnhanced.jpeg"
            alt="A hiker walking a narrow ridge towards a green mountain peak"
            fill
            preload
            sizes="(min-width: 768px) calc(100vw - 592px), 0px"
            className="object-cover"
          />
        </div>
      </div>
    </div>
  );
}
