import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { BellIcon } from "@/components/dashboard/icons";
import { DemoNote } from "@/components/dashboard/demo-note";
import {
  AddGoalForm,
  GoalCheckbox,
  ScheduleList,
  type ScheduleRow,
} from "@/components/dashboard/forms";
import { getViewer, listGoals, nextCheckin, type Goal } from "@/lib/goals";
import { frequencyLabel, modeLabel } from "@/lib/options";
import { daysUntil, format, hourIn, toInputs } from "@/lib/time";

export const metadata = { title: "Home" };

const card = "rounded-[22px] bg-white px-[26px] pt-[26px] pb-[26px] shadow-[0_8px_30px_rgba(43,48,40,0.06)]";
const cardTitle = "text-[22px] leading-7 font-semibold tracking-[-0.06em]";
const cardSub = "mt-[3px] text-[14px] leading-5 tracking-[-0.01em] text-muted";

export default function DashboardHome() {
  return (
    <main className="mx-auto max-w-[1060px] px-5 pt-8 pb-16 md:px-10 md:pt-[37px]">
      <Suspense fallback={<HomeSkeleton />}>
        <Home />
      </Suspense>
    </main>
  );
}

function repeatLabel(goal: Goal) {
  const mode = `${modeLabel(goal.mode)} mode`;
  if (!goal.frequency) return "No check-in set";
  if (goal.frequency === "once") return `One check-in · ${mode}`;
  return `Repeats ${frequencyLabel(goal.frequency)!.toLowerCase()} · ${mode}`;
}

async function Home() {
  const viewer = await getViewer();
  const goals = await listGoals(viewer);
  const { tz } = viewer;
  const now = new Date();
  const hour = hourIn(tz, now);
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const active = goals.filter((g) => g.status === "active");
  const next = nextCheckin(goals);
  const unscheduled = active.filter((g) => !g.next_checkin_at);

  // Suggest a check-in two weeks out at 07:00 for goals without one.
  const suggestion = new Date(now.getTime() + 14 * 86_400_000);
  const rows: ScheduleRow[] = unscheduled.map((g) => ({
    id: g.id,
    title: g.title,
    date: toInputs(suggestion, tz).date,
    time: "07:00",
    frequency: "weekly",
  }));

  return (
    <>
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[14px] leading-5 tracking-[-0.01em] text-muted">
            {format(now, tz, { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="mt-px text-[32px] leading-[38px] font-semibold tracking-[-0.065em] md:text-[38px] md:leading-[42px]">
            {greeting}, {viewer.name}
          </h1>
        </div>
        <Link
          href="/dashboard/settings"
          aria-label="Reminder settings"
          className="flex h-[44px] w-[60px] shrink-0 items-center justify-center rounded-full border border-ink transition-colors hover:bg-ink hover:text-white"
        >
          <BellIcon width={18} height={18} />
        </Link>
      </header>

      {/* Next check-in */}
      <section className="relative isolate mt-6 overflow-hidden rounded-[22px] text-white md:mt-[25px]">
        <Image
          src="/images/bgEnhanced.jpeg"
          alt=""
          fill
          preload
          sizes="(min-width: 768px) 980px, 100vw"
          className="-z-10 object-cover object-[50%_75%]"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-black/55 via-black/25 to-transparent" />
        <div className="flex min-h-[229px] flex-col justify-center px-[22px] py-8">
          {next ? (
            <>
              <p className="text-[14px] font-medium tracking-[-0.02em]">
                Next check-in · {inDays(daysUntil(new Date(next.next_checkin_at!), now))}
              </p>
              <h2 className="mt-1 text-[38px] leading-[46px] font-semibold tracking-[-0.06em] md:text-[44px]">
                {next.title}
              </h2>
              <p className="text-[14px] font-medium tracking-[-0.02em]">
                {format(next.next_checkin_at!, tz, { weekday: "long", day: "numeric", month: "long" })},{" "}
                {format(next.next_checkin_at!, tz, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}
              </p>
              <Link
                href={`/dashboard/check-ins?goal=${next.id}`}
                className="mt-[14px] flex h-[38px] w-fit items-center rounded-full bg-white px-5 text-[14px] tracking-[-0.01em] text-ink transition-opacity hover:opacity-90"
              >
                Start check-in early
              </Link>
            </>
          ) : (
            <>
              <p className="text-[14px] font-medium tracking-[-0.02em]">No check-ins yet</p>
              <h2 className="mt-1 text-[38px] leading-[46px] font-semibold tracking-[-0.06em] md:text-[44px]">
                Pick your first checkpoint
              </h2>
              <p className="text-[14px] font-medium tracking-[-0.02em]">
                Add a goal below, then choose when we should ask about it.
              </p>
            </>
          )}
        </div>
      </section>

      {/* Add a goal */}
      <section id="add-goal" className={`${card} mt-6 scroll-mt-6`}>
        <h2 className={cardTitle}>Add a goal</h2>
        <p className={cardSub}>Type it in, or tap the camera to snap your list and we&rsquo;ll add the goals for you.</p>
        <AddGoalForm />
      </section>

      {/* Set your check-ins */}
      {rows.length > 0 && (
        <section className={`${card} mt-6`}>
          <h2 className={cardTitle}>Set your check-ins</h2>
          <p className={cardSub}>
            {rows.length === 1 ? "1 goal needs" : `${rows.length} goals need`} a check-in. Choose when we should ask
            about each.
          </p>
          <ScheduleList key={rows.map((r) => r.id).join()} rows={rows} tz={tz} />
        </section>
      )}

      {/* Your goals */}
      <section className={`${card} mt-6`}>
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className={cardTitle}>Your goals</h2>
            <p className={cardSub}>Next check-in for each.</p>
          </div>
          <Link href="/dashboard/goals" className="text-[14px] tracking-[-0.01em] underline underline-offset-2">
            All goals
          </Link>
        </div>
        {active.length === 0 ? (
          <p className="mt-[18px] border-t border-[#ecebe6] pt-5 text-[15px] text-muted">
            No active goals. Add one above. You don&rsquo;t need many.
          </p>
        ) : (
          <ul className="mt-[18px] border-t border-[#ecebe6]">
            {active.map((goal) => (
              <li key={goal.id} className="relative flex items-start gap-4 border-b border-[#ecebe6] py-[15px] last:border-b-0">
                <span className="pt-1 pl-1">
                  <GoalCheckbox id={goal.id} title={goal.title} done={false} />
                </span>
                <Link href={`/dashboard/goals?goal=${goal.id}`} className="flex-1 hover:opacity-75">
                  <span className="block text-[17px] leading-6 tracking-[-0.03em]">{goal.title}</span>
                  <span className="block text-[13px] leading-5 tracking-[-0.01em] text-muted">{repeatLabel(goal)}</span>
                </Link>
                <span className="pt-[10px] text-[14px] tracking-[-0.01em]">
                  {goal.next_checkin_at ? format(goal.next_checkin_at, tz, { day: "numeric", month: "short" }) : "—"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {viewer.mode === "demo" && <DemoNote />}
    </>
  );
}

function inDays(n: number) {
  if (n <= 0) return "today";
  if (n === 1) return "tomorrow";
  return `in ${n} days`;
}

function HomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your dashboard" className="animate-pulse">
      <div className="h-5 w-40 rounded bg-stone" />
      <div className="mt-2 h-10 w-72 rounded bg-stone" />
      <div className="mt-6 h-[229px] rounded-[22px] bg-stone" />
      <div className="mt-6 h-[170px] rounded-[22px] bg-white" />
      <div className="mt-6 h-[260px] rounded-[22px] bg-white" />
    </div>
  );
}
