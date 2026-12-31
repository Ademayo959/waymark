import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { DemoNote } from "@/components/dashboard/demo-note";
import { countReplies, getViewer, listAllEvents, listGoals, type Goal } from "@/lib/goals";
import { modeLabel } from "@/lib/options";
import { format, toInputs } from "@/lib/time";

export const metadata = { title: "Journey" };

const card = "rounded-[22px] bg-white p-[26px] shadow-[0_8px_30px_rgba(43,48,40,0.06)]";

export default function JourneyPage() {
  return (
    <main className="mx-auto max-w-[1060px] px-5 pt-8 pb-16 md:px-10 md:pt-[37px]">
      <Suspense fallback={<JourneySkeleton />}>
        <Journey />
      </Suspense>
    </main>
  );
}

async function Journey() {
  const viewer = await getViewer();
  const [goals, events, replies] = await Promise.all([listGoals(viewer), listAllEvents(viewer), countReplies(viewer)]);
  const { tz } = viewer;
  const now = new Date();
  const year = toInputs(now, tz).date.slice(0, 4);

  const byId = new Map(goals.map((g) => [g.id, g]));
  const done = goals.filter((g) => g.status === "done");
  const active = goals.filter((g) => g.status === "active");
  const average = active.length ? Math.round(active.reduce((n, g) => n + g.progress, 0) / active.length) : 0;

  // Timeline grouped by month, newest first.
  const months: { label: string; items: typeof events }[] = [];
  for (const e of events) {
    const label = format(e.created_at, tz, { month: "long", year: "numeric" });
    const last = months.at(-1);
    if (last?.label === label) last.items.push(e);
    else months.push({ label, items: [e] });
  }

  return (
    <>
      <header>
        <p className="text-[14px] leading-5 tracking-[-0.01em] text-muted">Your {year} so far</p>
        <h1 className="mt-px text-[32px] leading-[38px] font-semibold tracking-[-0.065em] md:text-[38px] md:leading-[42px]">
          Journey
        </h1>
      </header>

      {/* Year at a glance */}
      <section aria-label="Year at a glance" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Stat value={goals.length} label={goals.length === 1 ? "goal set" : "goals set"} />
        <Stat value={done.length} label="finished" />
        <Stat value={`${average}%`} label="average progress" />
        <Stat value={replies} label={replies === 1 ? "check-in reply" : "check-in replies"} />
      </section>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        {/* Timeline */}
        <section className={card} aria-labelledby="timeline">
          <h2 id="timeline" className="text-[22px] leading-7 font-semibold tracking-[-0.06em]">
            Timeline
          </h2>
          <p className="mt-[3px] text-[14px] leading-5 text-muted">Every update, from your chats and your goals.</p>
          {months.length === 0 ? (
            <div className="mt-5 border-t border-[#ecebe6] pt-5 text-[15px] text-muted">
              Nothing yet. Your first check-in starts the story.{" "}
              <Link href="/dashboard/check-ins" className="text-ink underline underline-offset-2">
                Open check-ins
              </Link>
            </div>
          ) : (
            <ol className="mt-5">
              {months.map((m) => (
                <li key={m.label} className="mt-6 first:mt-0">
                  <h3 className="text-[13px] font-medium tracking-[0.02em] text-muted uppercase">{m.label}</h3>
                  <ol className="mt-3 border-l-2 border-[#e9e7dd] pl-5">
                    {m.items.map((e) => {
                      const goal = byId.get(e.goal_id);
                      const finished = /done|finish/i.test(e.note);
                      return (
                        <li key={e.id} className="relative pb-5 last:pb-0">
                          <span
                            aria-hidden="true"
                            className={`absolute top-[5px] -left-[27px] size-3 rounded-full ring-4 ring-white ${
                              finished ? "bg-ink" : "bg-mist"
                            }`}
                          />
                          <p className="text-[16px] leading-6 tracking-[-0.02em]">{e.note}</p>
                          <p className="text-[13px] leading-5 text-muted">
                            {goal ? (
                              <Link href={`/dashboard/check-ins?goal=${goal.id}`} className="underline-offset-2 hover:underline">
                                {goal.title}
                              </Link>
                            ) : (
                              "Removed goal"
                            )}
                            {" · "}
                            {format(e.created_at, tz, { weekday: "short", day: "numeric", month: "short" })}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                </li>
              ))}
            </ol>
          )}
        </section>

        <aside className="space-y-6">
          {/* Finished */}
          <section className="relative isolate overflow-hidden rounded-[22px] text-white">
            <Image src="/images/peakEnhanced.jpeg" alt="" fill sizes="340px" className="-z-10 object-cover" />
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/70 via-black/30 to-black/10" />
            <div className="flex min-h-[200px] flex-col justify-end p-6">
              <p className="text-[14px] font-medium">Finished</p>
              {done.length === 0 ? (
                <p className="mt-1 text-[22px] leading-7 font-semibold tracking-[-0.05em]">Your first summit is ahead.</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {done.map((g) => (
                    <li key={g.id} className="text-[20px] leading-7 font-semibold tracking-[-0.05em]">
                      ✓ {g.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* In progress */}
          <section className={card} aria-labelledby="in-progress">
            <h2 id="in-progress" className="text-[22px] leading-7 font-semibold tracking-[-0.06em]">
              In progress
            </h2>
            {active.length === 0 ? (
              <p className="mt-3 text-[15px] text-muted">
                No active goals.{" "}
                <Link href="/dashboard#add-goal" className="text-ink underline underline-offset-2">
                  Add one
                </Link>
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {active.map((g) => (
                  <ProgressRow key={g.id} goal={g} />
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
      {viewer.mode === "demo" && <DemoNote />}
    </>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="rounded-[18px] bg-white px-5 py-4 shadow-[0_8px_30px_rgba(43,48,40,0.06)]">
      <p className="text-[32px] leading-10 font-semibold tracking-[-0.06em] tabular-nums">{value}</p>
      <p className="text-[14px] text-muted">{label}</p>
    </div>
  );
}

function ProgressRow({ goal }: { goal: Goal }) {
  return (
    <li>
      <Link href={`/dashboard/goals?goal=${goal.id}`} className="block hover:opacity-80">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-[16px] tracking-[-0.02em]">{goal.title}</span>
          <span className="text-[13px] tabular-nums">{goal.progress}%</span>
        </span>
        <span
          className="mt-2 block h-[5px] overflow-hidden rounded-full bg-[#e9e7dd]"
          role="progressbar"
          aria-label={`${goal.title} progress`}
          aria-valuenow={goal.progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span className="block h-full rounded-full bg-ink" style={{ width: `${goal.progress}%` }} />
        </span>
        <span className="mt-1 block text-[12px] text-muted">{modeLabel(goal.mode)} mode</span>
      </Link>
    </li>
  );
}

function JourneySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your journey" className="animate-pulse">
      <div className="h-5 w-32 rounded bg-stone" />
      <div className="mt-2 h-10 w-48 rounded bg-stone" />
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[88px] rounded-[18px] bg-white" />
        ))}
      </div>
      <div className="mt-6 h-[420px] rounded-[22px] bg-white" />
    </div>
  );
}
