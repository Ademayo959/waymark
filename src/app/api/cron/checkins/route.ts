import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { openingMessage } from "@/lib/ai";
import type { Mode } from "@/lib/options";
import { sendPush, type StoredSubscription } from "@/lib/push";
import { getAdminClient } from "@/lib/supabase/admin";
import { nextOccurrence, safeTimeZone } from "@/lib/time";

/**
 * Daily reminder job, run by Vercel Cron (see vercel.json). For every active
 * goal with a check-in due within the next 12 hours, it writes the opening
 * chat message, sends a push notification and moves the next check-in on.
 *
 * Vercel sends `Authorization: Bearer $CRON_SECRET`. Anyone else gets 401.
 */

const WINDOW_MS = 12 * 60 * 60 * 1000;
const MAX_GOALS = 100;
const TIME_BUDGET_MS = 45_000;

type DueGoal = {
  id: string;
  user_id: string;
  title: string;
  done_means: string | null;
  progress: number;
  frequency: string | null;
  mode: Mode;
  next_checkin_at: string;
  last_notified_at: string | null;
  timezone: string | null;
};

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = getAdminClient();
  if (!admin) {
    console.error("Cron: SUPABASE_SECRET_KEY is not set.");
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const started = Date.now();
  const now = new Date();
  const windowEnd = new Date(now.getTime() + WINDOW_MS);

  const { data, error } = await admin
    .from("goals")
    .select("id,user_id,title,done_means,progress,frequency,mode,next_checkin_at,last_notified_at,timezone")
    .eq("status", "active")
    .not("next_checkin_at", "is", null)
    .lte("next_checkin_at", windowEnd.toISOString())
    .order("next_checkin_at", { ascending: true })
    .limit(MAX_GOALS);
  if (error) {
    console.error("Cron: loading due goals failed:", error.code, error.message);
    return NextResponse.json({ error: "Query failed" }, { status: 500 });
  }

  // Skip one-off check-ins we've already reminded about.
  const due = ((data ?? []) as DueGoal[]).filter(
    (g) =>
      +new Date(g.next_checkin_at) <= +windowEnd &&
      (!g.last_notified_at || +new Date(g.last_notified_at) < +new Date(g.next_checkin_at) - WINDOW_MS),
  );

  const names = new Map<string, string>();
  const subs = new Map<string, (StoredSubscription & { id: string })[]>();
  let notified = 0;
  let pushes = 0;

  for (const goal of due) {
    if (Date.now() - started > TIME_BUDGET_MS) break;

    if (!names.has(goal.user_id)) {
      const { data: u } = await admin.auth.admin.getUserById(goal.user_id);
      const meta = u.user?.user_metadata ?? {};
      const full = String(meta.full_name ?? meta.name ?? "").trim();
      names.set(goal.user_id, full.split(/\s+/)[0] || u.user?.email?.split("@")[0] || "there");
      const { data: s } = await admin
        .from("push_subscriptions")
        .select("id,endpoint,p256dh,auth")
        .eq("user_id", goal.user_id);
      subs.set(goal.user_id, (s ?? []) as (StoredSubscription & { id: string })[]);
    }
    const name = names.get(goal.user_id)!;
    const tz = safeTimeZone(goal.timezone);

    const content = await openingMessage({ goal, name, tz });
    const { error: msgError } = await admin
      .from("chat_messages")
      .insert({ goal_id: goal.id, user_id: goal.user_id, role: "assistant", content });
    if (msgError) {
      console.error("Cron: saving message failed:", msgError.code, msgError.message);
      continue;
    }

    for (const sub of subs.get(goal.user_id) ?? []) {
      const result = await sendPush(sub, {
        title: goal.title,
        body: content,
        url: `/dashboard/check-ins?goal=${goal.id}`,
        tag: `checkin-${goal.id}`,
      });
      if (result === "sent") pushes++;
      if (result === "gone") await admin.from("push_subscriptions").delete().eq("id", sub.id);
    }

    // Repeating goals move to the next check-in after this window.
    const repeat = goal.frequency && goal.frequency !== "once";
    const next = repeat ? nextOccurrence(goal.next_checkin_at, goal.frequency, windowEnd) : null;
    await admin
      .from("goals")
      .update({ last_notified_at: now.toISOString(), ...(next ? { next_checkin_at: next.toISOString() } : {}) })
      .eq("id", goal.id);
    notified++;
  }

  return NextResponse.json({ due: due.length, notified, pushes });
}
