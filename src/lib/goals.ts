import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Frequency, Mode } from "@/lib/options";
import { firstName, verifiedUser } from "@/lib/session";
import { getAuthClient } from "@/lib/supabase/server";
import { nextOccurrence, safeTimeZone, toInputs, zonedToUtc } from "@/lib/time";

export type GoalStatus = "active" | "done" | "paused";
export type { Frequency, Mode };

export type Goal = {
  id: string;
  title: string;
  done_means: string | null;
  status: GoalStatus;
  progress: number;
  frequency: Frequency | null;
  mode: Mode;
  next_checkin_at: string | null;
  created_at: string;
};

export type GoalEvent = { id: string; goal_id: string; note: string; created_at: string };

export type Viewer =
  | { mode: "demo"; name: string; tz: string }
  | { mode: "live"; name: string; email: string; tz: string; supabase: SupabaseClient };

/**
 * Data access layer for the dashboard. Without Supabase keys the dashboard
 * runs on sample data so the UI can be previewed; with keys it requires a
 * signed-in user and every query is limited by row-level security.
 */
// Memoised per request: the layout and the page both ask for the viewer.
export const getViewer = cache(async (): Promise<Viewer> => {
  // Dashboard data is per request and depends on the current time.
  await io();
  const [cookieStore, supabase] = await Promise.all([cookies(), getAuthClient()]);
  const tz = safeTimeZone(cookieStore.get("tz")?.value);
  if (!supabase) return { mode: "demo", name: "Ada", tz };
  const user = await verifiedUser(supabase);
  if (!user) redirect("/login");
  return { mode: "live", name: firstName(user.meta, user.email), email: user.email, tz, supabase };
});

const GOAL_COLUMNS = "id,title,done_means,status,progress,frequency,mode,next_checkin_at,created_at";

export async function listGoals(viewer: Viewer): Promise<Goal[]> {
  if (viewer.mode === "demo") return demoGoals(viewer.tz);
  const { data, error } = await viewer.supabase
    .from("goals")
    .select(GOAL_COLUMNS)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("listGoals failed:", error.code, error.message);
    throw new Error("Couldn't load your goals.");
  }
  return (data as Goal[]).map(rollForward);
}

export async function listEvents(viewer: Viewer, goalId: string): Promise<GoalEvent[]> {
  if (viewer.mode === "demo") return demoEvents(viewer.tz).filter((e) => e.goal_id === goalId);
  const { data, error } = await viewer.supabase
    .from("goal_events")
    .select("id,goal_id,note,created_at")
    .eq("goal_id", goalId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) {
    console.error("listEvents failed:", error.code, error.message);
    return [];
  }
  return data as GoalEvent[];
}

/** Every goal update for the Journey page, newest first. */
export async function listAllEvents(viewer: Viewer, limit = 300): Promise<GoalEvent[]> {
  if (viewer.mode === "demo") return demoEvents(viewer.tz);
  const { data, error } = await viewer.supabase
    .from("goal_events")
    .select("id,goal_id,note,created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("listAllEvents failed:", error.code, error.message);
    return [];
  }
  return data as GoalEvent[];
}

/** How many check-in messages the user has sent, for Journey stats. */
export async function countReplies(viewer: Viewer): Promise<number> {
  if (viewer.mode === "demo") return 4;
  const { count, error } = await viewer.supabase
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("role", "user");
  if (error) console.error("countReplies failed:", error.code, error.message);
  return count ?? 0;
}

/** Repeating check-ins that are in the past are shown at their next date. */
function rollForward(goal: Goal): Goal {
  if (!goal.next_checkin_at || goal.frequency === "once") return goal;
  const next = nextOccurrence(goal.next_checkin_at, goal.frequency);
  return { ...goal, next_checkin_at: next ? next.toISOString() : goal.next_checkin_at };
}

/** The soonest upcoming check-in across active goals. */
export function nextCheckin(goals: Goal[]) {
  const now = Date.now();
  return goals
    .filter((g) => g.status === "active" && g.next_checkin_at)
    .filter((g) => new Date(g.next_checkin_at!).getTime() > now)
    .sort((a, b) => +new Date(a.next_checkin_at!) - +new Date(b.next_checkin_at!))[0];
}

/* ---------- Sample data (shown only when Supabase isn't configured) ---------- */

/** An ISO time `daysFromNow` days away, at `hour`:00 on the viewer's clock. */
function at(tz: string, daysFromNow: number, hour: number) {
  const day = new Date(Date.now() + daysFromNow * 86_400_000);
  const { date } = toInputs(day, tz);
  const d = zonedToUtc(date, `${String(hour).padStart(2, "0")}:00`, tz) ?? day;
  return d.toISOString();
}

function demoGoals(tz: string): Goal[] {
  const at_ = (d: number, h: number) => at(tz, d, h);
  const created = at_(-30, 9);
  return [
    {
      id: "demo-run",
      title: "Run 5 km",
      done_means: "5 km without stopping, by 30 June.",
      status: "active",
      progress: 40,
      frequency: "weekly",
      mode: "normal",
      next_checkin_at: at_(9, 7),
      created_at: created,
    },
    {
      id: "demo-portfolio",
      title: "Finish my portfolio",
      done_means: "Three case studies live on my site.",
      status: "active",
      progress: 66,
      frequency: "monthly",
      mode: "soft",
      next_checkin_at: at_(35, 18),
      created_at: created,
    },
    {
      id: "demo-books",
      title: "Read 12 books",
      done_means: "One book a month, any genre.",
      status: "active",
      progress: 33,
      frequency: "quarterly",
      mode: "strict",
      next_checkin_at: at_(95, 19),
      created_at: created,
    },
  ];
}

function demoEvents(tz: string): GoalEvent[] {
  const at_ = (d: number, h: number) => at(tz, d, h);
  return [
    { id: "e1", goal_id: "demo-run", note: "Ran 2 km without stopping", created_at: at_(-5, 8) },
    { id: "e2", goal_id: "demo-run", note: "Missed, exam week", created_at: at_(-12, 8) },
    { id: "e3", goal_id: "demo-run", note: "First run", created_at: at_(-19, 8) },
    { id: "e4", goal_id: "demo-portfolio", note: "Second case study drafted", created_at: at_(-8, 18) },
    { id: "e5", goal_id: "demo-books", note: "Finished book four", created_at: at_(-3, 20) },
  ];
}
