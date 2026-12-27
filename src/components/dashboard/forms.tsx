"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  addGoal,
  deleteGoal,
  logProgress,
  saveSchedules,
  setGoalStatus,
  type ActionState,
} from "@/app/dashboard/actions";
import { guard, showError, toast, useResultToast } from "@/components/toast";
import { CameraIcon } from "./icons";

const idle: ActionState = { status: "idle" };

// Wrapped once so network failures become toasts (see guard()).
const safeAddGoal = guard(addGoal);
const safeLogProgress = guard(logProgress);
const safeSaveSchedules = guard(saveSchedules);

/** Native date/time controls, matching the design's browser-default look. */
export const nativeControl =
  "h-[37px] rounded-[8px] border border-[#d5d6d4] bg-white px-2.5 font-[Arial,Helvetica,sans-serif] text-[15px] tracking-normal text-ink [font-variation-settings:normal] focus:border-ink focus:outline-none";

/** Runs a Server Action from an event handler and toasts any error. */
async function runAction(fn: () => Promise<ActionState>) {
  try {
    const res = await fn();
    if (res?.status === "error") toast.error(res.message, { id: res.message });
    return res;
  } catch (error) {
    showError(error);
  }
}

/* ---------- Add a goal ---------- */

export function AddGoalForm() {
  const [state, action, pending] = useActionState(safeAddGoal, idle);
  useResultToast(state);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "ok") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} noValidate>
      <div className="mt-[17px] flex h-[54px] items-center rounded-full bg-paper p-[5px] pl-5">
        <label htmlFor="goal-title" className="sr-only">
          New goal
        </label>
        <input
          id="goal-title"
          name="title"
          type="text"
          maxLength={200}
          required
          placeholder="This year, I want to…"
          className="h-full min-w-0 flex-1 bg-transparent font-[Arial,Helvetica,sans-serif] text-base tracking-normal [font-variation-settings:normal] placeholder:text-placeholder focus:outline-none"
        />
        <button
          type="button"
          disabled
          title="Photo capture is coming soon"
          aria-label="Add goals from a photo (coming soon)"
          className="mr-2 flex h-[42px] w-[42px] shrink-0 cursor-not-allowed items-center justify-center rounded-full bg-white"
        >
          <CameraIcon width={18} height={18} />
        </button>
        <button
          type="submit"
          disabled={pending}
          className="h-[40px] shrink-0 rounded-full bg-ink px-5 text-[15px] tracking-[-0.01em] text-white transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
    </form>
  );
}

/* ---------- Frequency segmented control ---------- */

const FREQUENCIES = [
  { value: "once", label: "Once" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
] as const;

export function Segmented({
  name,
  value,
  onChange,
  label,
}: {
  name: string;
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-[35px] w-fit items-center rounded-full bg-paper p-[3px]">
      {FREQUENCIES.map((f) => (
        <label
          key={f.value}
          className={`flex h-full cursor-pointer items-center rounded-full px-[13px] text-[14px] tracking-[-0.01em] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink/40 ${
            value === f.value ? "bg-ink text-white" : "text-ink hover:bg-white/70"
          }`}
        >
          <input
            type="radio"
            name={name}
            value={f.value}
            checked={value === f.value}
            onChange={() => onChange(f.value)}
            className="sr-only"
          />
          {f.label}
        </label>
      ))}
    </div>
  );
}

/* ---------- Set your check-ins (several goals at once) ---------- */

export type ScheduleRow = { id: string; title: string; date: string; time: string; frequency: string };

export function ScheduleList({ rows, tz }: { rows: ScheduleRow[]; tz: string }) {
  const [state, action, pending] = useActionState(safeSaveSchedules, idle);
  useResultToast(state);
  const [freq, setFreq] = useState<Record<string, string>>(
    Object.fromEntries(rows.map((r) => [r.id, r.frequency])),
  );

  return (
    <form action={action} noValidate>
      <input type="hidden" name="tz" value={tz} />
      <ul className="mt-[18px] border-t border-[#ecebe6]">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex flex-col gap-3 border-b border-[#ecebe6] py-4 md:h-[67px] md:flex-row md:items-center md:gap-0 md:py-0"
          >
            <input type="hidden" name="goalId" value={row.id} />
            <span className="flex-1 text-[17px] tracking-[-0.03em]">{row.title}</span>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="date"
                name="date"
                defaultValue={row.date}
                required
                aria-label={`Check-in date for ${row.title}`}
                className={`${nativeControl} w-[142px]`}
              />
              <input
                type="time"
                name="time"
                defaultValue={row.time}
                required
                aria-label={`Check-in time for ${row.title}`}
                className={`${nativeControl} w-[121px]`}
              />
              <input type="hidden" name="frequency" value={freq[row.id]} />
              <Segmented
                name={`freq-${row.id}`}
                label={`How often to check in on ${row.title}`}
                value={freq[row.id]}
                onChange={(v) => setFreq((f) => ({ ...f, [row.id]: v }))}
              />
            </div>
          </li>
        ))}
      </ul>
      <button
        type="submit"
        disabled={pending}
        className="mt-6 h-[40px] rounded-full bg-ink px-5 text-[15px] tracking-[-0.01em] text-white transition-opacity hover:opacity-85 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save check-ins"}
      </button>
    </form>
  );
}

/* ---------- Single goal schedule (goal detail, saves on change) ---------- */

export function ScheduleEditor({ row, tz }: { row: ScheduleRow; tz: string }) {
  const [state, action, pending] = useActionState(safeSaveSchedules, idle);
  useResultToast(state);
  const [freq, setFreq] = useState(row.frequency);

  // Saves as soon as the date, time or frequency changes. The radios are named
  // "frequency", so the submitted form already has the new value.
  return (
    <form action={action} noValidate onChange={(e) => e.currentTarget.requestSubmit()}>
      <input type="hidden" name="tz" value={tz} />
      <input type="hidden" name="goalId" value={row.id} />
      <div className="mt-[10px] flex flex-wrap gap-0.5">
        <input
          type="date"
          name="date"
          defaultValue={row.date}
          aria-label="Check-in date"
          className={`${nativeControl} w-[142px]`}
        />
        <input
          type="time"
          name="time"
          defaultValue={row.time}
          aria-label="Check-in time"
          className={`${nativeControl} w-[121px]`}
        />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Segmented name="frequency" label="How often to check in" value={freq} onChange={setFreq} />
        <span aria-live="polite" className="text-[13px] text-muted">
          {pending ? "Saving…" : state.status === "ok" ? "Saved" : ""}
        </span>
      </div>
    </form>
  );
}

/* ---------- Tick a goal done ---------- */

export function GoalCheckbox({ id, title, done }: { id: string; title: string; done: boolean }) {
  const [pending, start] = useTransition();
  return (
    <>
      <input
        type="checkbox"
        aria-label={done ? `Mark ${title} as not done` : `Mark ${title} as done`}
        defaultChecked={done}
        disabled={pending}
        onChange={(e) => {
          const checked = e.currentTarget.checked;
          const box = e.currentTarget;
          start(async () => {
            const res = await runAction(() => setGoalStatus(id, checked ? "done" : "active"));
            // Undo the tick if it didn't save.
            if (res?.status !== "ok") box.checked = !checked;
          });
        }}
        className="mt-[3px] h-[19px] w-[19px] shrink-0 cursor-pointer appearance-none rounded-[3px] border border-[#767676] bg-white checked:border-ink checked:bg-ink checked:bg-[url('data:image/svg+xml;utf8,<svg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2016%2016%22><path%20d=%22M3.5%208.5l3%203%206-7%22%20fill=%22none%22%20stroke=%22white%22%20stroke-width=%222%22/></svg>')] focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:outline-none disabled:opacity-50"
      />
    </>
  );
}

/* ---------- Goal actions ---------- */

const outline =
  "h-[40px] rounded-full border border-ink px-5 text-[15px] tracking-[-0.01em] text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-60";

export function GoalActions({ id, status }: { id: string; status: "active" | "done" | "paused" }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionState>) =>
    start(async () => {
      await runAction(fn);
    });

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2">
        {status !== "done" ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => setGoalStatus(id, "done"))}
            className="h-[40px] rounded-full bg-ink px-5 text-[15px] tracking-[-0.01em] text-white transition-opacity hover:opacity-85 disabled:opacity-60"
          >
            Mark done
          </button>
        ) : (
          <button type="button" disabled={pending} onClick={() => run(() => setGoalStatus(id, "active"))} className={outline}>
            Reopen
          </button>
        )}
        {status === "active" && (
          <button type="button" disabled={pending} onClick={() => run(() => setGoalStatus(id, "paused"))} className={outline}>
            Pause
          </button>
        )}
        {status === "paused" && (
          <button type="button" disabled={pending} onClick={() => run(() => setGoalStatus(id, "active"))} className={outline}>
            Resume
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm("Delete this goal and its history? This can't be undone.")) run(() => deleteGoal(id));
          }}
          className={outline}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

/* ---------- Log an update ---------- */

export function LogProgressForm({ id, progress }: { id: string; progress: number }) {
  const [state, action, pending] = useActionState(safeLogProgress, idle);
  useResultToast(state);
  const [value, setValue] = useState(progress);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "ok") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} noValidate className="mt-4">
      <input type="hidden" name="goalId" value={id} />
      <label htmlFor={`note-${id}`} className="sr-only">
        What happened?
      </label>
      <div className="flex gap-2">
        <input
          id={`note-${id}`}
          name="note"
          type="text"
          maxLength={300}
          placeholder="Add an update, e.g. ran 3 km"
          className="h-[40px] min-w-0 flex-1 rounded-full bg-paper px-4 font-[Arial,Helvetica,sans-serif] text-[15px] tracking-normal [font-variation-settings:normal] placeholder:text-placeholder focus:outline-none focus:ring-2 focus:ring-ink/20"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-[40px] shrink-0 rounded-full bg-ink px-4 text-[15px] tracking-[-0.01em] text-white transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Add"}
        </button>
      </div>
      <label className="mt-3 flex items-center gap-3 text-[13px] text-muted">
        Progress
        <input
          type="range"
          name="progress"
          min={0}
          max={100}
          step={5}
          value={value}
          onChange={(e) => setValue(Number(e.currentTarget.value))}
          className="flex-1 accent-ink"
        />
        <span className="w-9 text-right text-ink tabular-nums">{value}%</span>
      </label>
    </form>
  );
}
