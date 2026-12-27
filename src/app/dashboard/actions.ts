"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuthClient } from "@/lib/supabase/server";
import { safeTimeZone, zonedToUtc } from "@/lib/time";

export type ActionState = { status: "idle" | "ok" } | { status: "error"; message: string };

const DEMO: ActionState = {
  status: "error",
  message: "This is sample data. Add your Supabase keys to save changes.",
};

/** Signed-in Supabase client, or an error state. RLS scopes every query to this user. */
async function session() {
  const supabase = await getAuthClient();
  if (!supabase) return { error: DEMO } as const;
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, userId: data.user.id } as const;
}

const id = z.string().uuid();
const title = z.string().trim().min(1, "Write the goal first.").max(200, "Keep it under 200 characters.");
const frequency = z.enum(["once", "weekly", "monthly"]);

function fail(message: string): ActionState {
  return { status: "error", message };
}

function firstIssue(error: z.ZodError) {
  return fail(error.issues[0]?.message ?? "Check the form and try again.");
}

export async function addGoal(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = z
    .object({
      title,
      doneMeans: z.string().trim().max(300).optional().transform((v) => v || null),
    })
    .safeParse({ title: formData.get("title") ?? "", doneMeans: formData.get("doneMeans") ?? undefined });
  if (!parsed.success) return firstIssue(parsed.error);

  const s = await session();
  if ("error" in s) return s.error!;

  const { error } = await s.supabase
    .from("goals")
    .insert({ title: parsed.data.title, done_means: parsed.data.doneMeans });
  if (error) {
    console.error("addGoal failed:", error.code, error.message);
    return fail("Couldn't save that goal. Please try again.");
  }
  refresh();
  return { status: "ok" };
}

const scheduleSchema = z.object({
  goalId: id,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a time."),
  frequency,
});

/** Saves one or many schedules. Fields are named `goalId`, `date`, `time`, `frequency` (repeated per goal). */
export async function saveSchedules(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const tz = safeTimeZone(String(formData.get("tz") ?? ""));
  const goalIds = formData.getAll("goalId");
  const dates = formData.getAll("date");
  const times = formData.getAll("time");
  const freqs = formData.getAll("frequency");

  const rows = [];
  for (let i = 0; i < goalIds.length; i++) {
    const parsed = scheduleSchema.safeParse({
      goalId: goalIds[i],
      date: dates[i],
      time: times[i],
      frequency: freqs[i],
    });
    if (!parsed.success) return firstIssue(parsed.error);
    const when = zonedToUtc(parsed.data.date, parsed.data.time, tz);
    if (!when) return fail("That date or time isn't valid.");
    rows.push({ ...parsed.data, when });
  }
  if (rows.length === 0) return fail("Nothing to save.");

  const s = await session();
  if ("error" in s) return s.error!;

  for (const row of rows) {
    const { error } = await s.supabase
      .from("goals")
      .update({ next_checkin_at: row.when.toISOString(), frequency: row.frequency })
      .eq("id", row.goalId);
    if (error) {
      console.error("saveSchedules failed:", error.code, error.message);
      return fail("Couldn't save your check-ins. Please try again.");
    }
  }
  refresh();
  return { status: "ok" };
}

export async function setGoalStatus(goalId: string, status: "active" | "done" | "paused") {
  const parsed = z.object({ goalId: id, status: z.enum(["active", "done", "paused"]) }).safeParse({ goalId, status });
  if (!parsed.success) return firstIssue(parsed.error);

  const s = await session();
  if ("error" in s) return s.error!;

  const update: Record<string, unknown> = { status };
  if (status === "done") update.progress = 100;
  const { error } = await s.supabase.from("goals").update(update).eq("id", goalId);
  if (error) {
    console.error("setGoalStatus failed:", error.code, error.message);
    return fail("Couldn't update that goal. Please try again.");
  }
  const note = status === "done" ? "Marked done" : status === "paused" ? "Paused" : "Resumed";
  await s.supabase.from("goal_events").insert({ goal_id: goalId, note });
  refresh();
  return { status: "ok" } as ActionState;
}

export async function deleteGoal(goalId: string): Promise<ActionState> {
  if (!id.safeParse(goalId).success) return fail("That goal doesn't exist.");
  const s = await session();
  if ("error" in s) return s.error!;

  const { error } = await s.supabase.from("goals").delete().eq("id", goalId);
  if (error) {
    console.error("deleteGoal failed:", error.code, error.message);
    return fail("Couldn't delete that goal. Please try again.");
  }
  redirect("/dashboard/goals");
}

export async function logProgress(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = z
    .object({
      goalId: id,
      note: z.string().trim().min(1, "Say what happened.").max(300, "Keep it under 300 characters."),
      progress: z.coerce.number().int().min(0).max(100),
    })
    .safeParse({
      goalId: formData.get("goalId"),
      note: formData.get("note") ?? "",
      progress: formData.get("progress"),
    });
  if (!parsed.success) return firstIssue(parsed.error);

  const s = await session();
  if ("error" in s) return s.error!;

  const { goalId, note, progress } = parsed.data;
  const { error } = await s.supabase.from("goal_events").insert({ goal_id: goalId, note });
  if (error) {
    console.error("logProgress failed:", error.code, error.message);
    return fail("Couldn't save that update. Please try again.");
  }
  await s.supabase.from("goals").update({ progress }).eq("id", goalId);
  refresh();
  return { status: "ok" };
}

export async function signOut() {
  const supabase = await getAuthClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}
