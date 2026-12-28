import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { DemoNote } from "@/components/dashboard/demo-note";
import { GoalActions, LogProgressForm, ScheduleEditor } from "@/components/dashboard/forms";
import { getViewer, listEvents, listGoals, type Goal, type GoalStatus } from "@/lib/goals";
import { frequencyLabel, modeLabel } from "@/lib/options";
import { format, toInputs } from "@/lib/time";

export const metadata = { title: "Goals" };

const TABS: { value: GoalStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "done", label: "Done" },
  { value: "paused", label: "Paused" },
];

export default function GoalsPage(props: PageProps<"/dashboard/goals">) {
  return (
    <main className="px-5 pt-8 pb-16 md:px-[34px] md:pt-[36px]">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-[36px] leading-[40px] font-semibold tracking-[-0.07em]">Goals</h1>
        <Link
          href="/dashboard#add-goal"
          className="flex h-[40px] items-center rounded-full bg-ink px-5 text-[15px] tracking-[-0.01em] text-white transition-opacity hover:opacity-85"
        >
          + Add goal
        </Link>
      </header>
      <Suspense fallback={<GoalsSkeleton />}>
        <GoalsView searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

function scheduleLine(goal: Goal, tz: string) {
  const freq = frequencyLabel(goal.frequency);
  if (!goal.next_checkin_at) return "No check-in set";
  const date = format(goal.next_checkin_at, tz, { day: "numeric", month: "short" });
  const when = freq === "Once" ? `Once · ${date}` : `${freq ?? "Check-in"} · next ${date}`;
  return `${when} · ${modeLabel(goal.mode)}`;
}

async function GoalsView({ searchParams }: { searchParams: PageProps<"/dashboard/goals">["searchParams"] }) {
  const params = await searchParams;
  const tab = (TABS.find((t) => t.value === params.status)?.value ?? "active") as GoalStatus;
  const viewer = await getViewer();
  const all = await listGoals(viewer);
  const goals = all.filter((g) => g.status === tab);
  const selected = goals.find((g) => g.id === params.goal) ?? goals[0];
  const events = selected ? await listEvents(viewer, selected.id) : [];
  const { tz } = viewer;
  const now = new Date();

  return (
    <>
      <nav aria-label="Goal status" className="mt-[22px] flex gap-1">
        {TABS.map((t) => {
          const count = all.filter((g) => g.status === t.value).length;
          return (
            <Link
              key={t.value}
              href={`/dashboard/goals?status=${t.value}`}
              aria-current={t.value === tab ? "page" : undefined}
              className={`flex h-[30px] items-center rounded-full px-[13px] text-[14px] tracking-[-0.01em] transition-colors ${
                t.value === tab ? "bg-ink text-white" : "hover:bg-stone"
              }`}
            >
              {t.label}
              {count > 0 && <span className="sr-only"> ({count})</span>}
            </Link>
          );
        })}
      </nav>

      {goals.length === 0 ? (
        <div className="mt-6 max-w-[570px] rounded-[20px] bg-white p-7">
          <p className="text-[17px] tracking-[-0.03em]">
            {tab === "active" ? "No active goals yet." : tab === "done" ? "Nothing finished yet. That's fine." : "No paused goals."}
          </p>
          {tab === "active" && (
            <Link href="/dashboard#add-goal" className="mt-2 inline-block text-[14px] underline underline-offset-2">
              Add your first goal
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-[22px] grid items-start gap-[22px] lg:grid-cols-[570px_1fr]">
          <ul className="space-y-[14px]">
            {goals.map((goal) => {
              const isSelected = goal.id === selected?.id;
              return (
                <li key={goal.id}>
                  <Link
                    href={`/dashboard/goals?status=${tab}&goal=${goal.id}`}
                    aria-current={isSelected ? "true" : undefined}
                    className={`block rounded-[20px] bg-white px-5 pt-[23px] pb-5 shadow-[0_8px_30px_rgba(43,48,40,0.06)] transition-shadow ${
                      isSelected ? "ring-2 ring-ink" : "hover:ring-1 hover:ring-ink/20"
                    }`}
                  >
                    <span className="flex items-start justify-between gap-4">
                      <span className="text-[17px] leading-6 font-semibold tracking-[-0.03em]">{goal.title}</span>
                      <span className="text-[13px] tracking-[-0.01em] tabular-nums">{goal.progress}%</span>
                    </span>
                    <span className="mt-[3px] block text-[14px] tracking-[-0.01em] text-muted">
                      {scheduleLine(goal, tz)}
                    </span>
                    <span
                      className="mt-[17px] block h-[5px] overflow-hidden rounded-full bg-[#e9e7dd]"
                      role="progressbar"
                      aria-label={`${goal.title} progress`}
                      aria-valuenow={goal.progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <span className="block h-full rounded-full bg-ink" style={{ width: `${goal.progress}%` }} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {selected && (
            <article
              key={selected.id}
              aria-label={`${selected.title} details`}
              className="overflow-hidden rounded-[20px] bg-white shadow-[0_8px_30px_rgba(43,48,40,0.06)] lg:sticky lg:top-6"
            >
              <div className="relative h-[170px]">
                <Image
                  src="/images/peakEnhanced.jpeg"
                  alt=""
                  fill
                  preload
                  sizes="(min-width: 1024px) 400px, 100vw"
                  className="object-cover object-[50%_55%]"
                />
              </div>
              <div className="px-6 pt-[26px] pb-6">
                <h2 className="text-[30px] leading-9 font-semibold tracking-[-0.06em]">{selected.title}</h2>
                <p className="mt-[6px] text-[14px] tracking-[-0.01em] text-muted">
                  {selected.done_means ? `Done means: ${selected.done_means}` : "Add what “done” looks like when you check in."}
                </p>

                <Link
                  href={`/dashboard/check-ins?goal=${selected.id}`}
                  className="mt-4 inline-flex h-[38px] items-center rounded-full bg-ink px-5 text-[14px] tracking-[-0.01em] text-white transition-opacity hover:opacity-85"
                >
                  Open check-in chat
                </Link>

                <h3 className="mt-[22px] text-[17px] font-semibold tracking-[-0.03em]">Check-in schedule</h3>
                <ScheduleEditor
                  tz={tz}
                  row={{
                    id: selected.id,
                    title: selected.title,
                    ...(selected.next_checkin_at
                      ? toInputs(selected.next_checkin_at, tz)
                      : { date: toInputs(new Date(now.getTime() + 14 * 86_400_000), tz).date, time: "07:00" }),
                    frequency: selected.frequency ?? "weekly",
                    mode: selected.mode,
                  }}
                />

                <h3 className="mt-[26px] text-[17px] font-semibold tracking-[-0.03em]">History</h3>
                {events.length === 0 ? (
                  <p className="mt-2 border-t border-[#ecebe6] pt-3 text-[14px] text-muted">No updates yet.</p>
                ) : (
                  <ul className="mt-1">
                    {events.map((e) => (
                      <li key={e.id} className="border-t border-[#ecebe6] py-[11px] text-[14px] tracking-[-0.01em]">
                        <span className="text-muted">{format(e.created_at, tz, { day: "numeric", month: "short" })}</span>
                        {" · "}
                        {e.note}
                      </li>
                    ))}
                  </ul>
                )}
                {selected.status !== "done" && <LogProgressForm id={selected.id} progress={selected.progress} />}

                <GoalActions id={selected.id} status={selected.status} />
              </div>
            </article>
          )}
        </div>
      )}
      {viewer.mode === "demo" && <DemoNote />}
    </>
  );
}

function GoalsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your goals" className="mt-[22px] animate-pulse">
      <div className="h-[30px] w-52 rounded-full bg-stone" />
      <div className="mt-[22px] grid gap-[22px] lg:grid-cols-[570px_1fr]">
        <div className="space-y-[14px]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[106px] rounded-[20px] bg-white" />
          ))}
        </div>
        <div className="h-[600px] rounded-[20px] bg-white" />
      </div>
    </div>
  );
}
