import Link from "next/link";

export function ComingSoon({ title, body }: { title: string; body: string }) {
  return (
    <main className="px-5 pt-8 pb-16 md:px-10 md:pt-[37px]">
      <h1 className="text-[36px] leading-[40px] font-semibold tracking-[-0.07em]">{title}</h1>
      <div className="mt-6 max-w-[620px] rounded-[22px] bg-white p-7 shadow-[0_8px_30px_rgba(43,48,40,0.06)]">
        <p className="text-[14px] tracking-[-0.01em] text-muted">Coming soon</p>
        <p className="mt-2 text-[17px] leading-[26px] tracking-[-0.03em]">{body}</p>
        <Link
          href="/dashboard/goals"
          className="mt-5 inline-flex h-[40px] items-center rounded-full bg-ink px-5 text-[15px] tracking-[-0.01em] text-white transition-opacity hover:opacity-85"
        >
          Go to your goals
        </Link>
      </div>
    </main>
  );
}
