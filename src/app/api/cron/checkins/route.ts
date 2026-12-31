import { randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { fallbackOpening } from "@/lib/ai";
import { firstName } from "@/lib/session";
import type { Mode } from "@/lib/options";
import { sendPush, type StoredSubscription } from "@/lib/push";
import { getAdminClient } from "@/lib/supabase/admin";
import { nextOccurrence } from "@/lib/time";

/**
 * Daily reminder job, run by Vercel Cron (see vercel.json). For every active
 * goal with a check-in due within the next 12 hours, it writes the opening
 * chat message, sends a push notification and moves the next check-in on.
 *
 * Built for the free tiers: openers come from written templates (no Gemini
 * calls, so the free AI quota is kept for chats), and work runs in parallel
 * batches inside Vercel Hobby's 60-second limit.
 *
 * Vercel sends `Authorization: Bearer $CRON_SECRET`. Anyone else gets 401.
 */

export const maxDuration = 60;

const WINDOW_MS = 12 * 60 * 60 * 1000;
const MAX_GOALS = 5000;
const TIME_BUDGET_MS = 50_000;
const CONCURRENCY = 25;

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
};

type Sub = StoredSubscription & { id: string; user_id: string };

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Runs `fn` over `items`, `limit` at a time. */
async function pool<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) await fn(items[i++]);
    }),
  );
}

function chunks<T>(items: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = getAdminClient();
  if (!admin) {
    console.error("Cron: SUPABASE_SECRET_KEY is not set.");
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const started = Date.now();
  const outOfTime = () => Date.now() - started > TIME_BUDGET_MS;
  const now = new Date();
  const windowEnd = new Date(now.getTime() + WINDOW_MS);

  // 1. Due goals (paged, 1,000 rows per request is Supabase's default cap).
  const due: DueGoal[] = [];
  for (let from = 0; from < MAX_GOALS; from += 1000) {
    const { data, error } = await admin
      .from("goals")
      .select("id,user_id,title,done_means,progress,frequency,mode,next_checkin_at,last_notified_at")
      .eq("status", "active")
      .not("next_checkin_at", "is", null)
      .lte("next_checkin_at", windowEnd.toISOString())
      .order("next_checkin_at", { ascending: true })
      .range(from, from + 999);
    if (error) {
      console.error("Cron: loading due goals failed:", error.code, error.message);
      return NextResponse.json({ error: "Query failed" }, { status: 500 });
    }
    due.push(...((data ?? []) as DueGoal[]));
    if (!data || data.length < 1000) break;
  }

  // Skip one-off check-ins we've already reminded about.
  const toSend = due.filter(
    (g) => !g.last_notified_at || +new Date(g.last_notified_at) < +new Date(g.next_checkin_at) - WINDOW_MS,
  );
  if (toSend.length === 0) return NextResponse.json({ due: 0, notified: 0, pushes: 0 });

  // 2. Names and push subscriptions for those users.
  const userIds = [...new Set(toSend.map((g) => g.user_id))];
  const names = new Map<string, string>();
  await pool(userIds, CONCURRENCY, async (id) => {
    const { data } = await admin.auth.admin.getUserById(id);
    names.set(id, firstName(data.user?.user_metadata, data.user?.email));
  });

  const subs = new Map<string, Sub[]>();
  for (const ids of chunks(userIds, 200)) {
    const { data } = await admin.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth").in("user_id", ids);
    for (const s of (data ?? []) as Sub[]) subs.set(s.user_id, [...(subs.get(s.user_id) ?? []), s]);
  }

  // 3. Opening messages, saved in bulk.
  const openers = toSend.map((goal) => ({
    goal,
    message: {
      id: randomUUID(),
      goal_id: goal.id,
      user_id: goal.user_id,
      role: "assistant" as const,
      content: fallbackOpening(goal, names.get(goal.user_id) ?? "there"),
    },
  }));
  const saved = new Set<string>();
  for (const batch of chunks(openers, 500)) {
    if (outOfTime()) break;
    const { error } = await admin.from("chat_messages").insert(batch.map((o) => o.message));
    if (error) console.error("Cron: saving messages failed:", error.code, error.message);
    else batch.forEach((o) => saved.add(o.goal.id));
  }

  // 4. Notifications and next check-in dates, in parallel.
  let notified = 0;
  let pushes = 0;
  const gone: string[] = [];
  await pool(
    openers.filter((o) => saved.has(o.goal.id)),
    CONCURRENCY,
    async ({ goal, message }) => {
      if (outOfTime()) return;
      for (const sub of subs.get(goal.user_id) ?? []) {
        const result = await sendPush(sub, {
          title: goal.title,
          body: message.content,
          url: `/dashboard/check-ins?goal=${goal.id}`,
          tag: `checkin-${goal.id}`,
        });
        if (result === "sent") pushes++;
        if (result === "gone") gone.push(sub.id);
      }
      // Repeating goals move to the next check-in after this window.
      const repeat = goal.frequency && goal.frequency !== "once";
      const next = repeat ? nextOccurrence(goal.next_checkin_at, goal.frequency, windowEnd) : null;
      await admin
        .from("goals")
        .update({ last_notified_at: now.toISOString(), ...(next ? { next_checkin_at: next.toISOString() } : {}) })
        .eq("id", goal.id);
      notified++;
    },
  );

  // Devices that unsubscribed or uninstalled.
  for (const ids of chunks(gone, 200)) await admin.from("push_subscriptions").delete().in("id", ids);

  return NextResponse.json({
    due: toSend.length,
    notified,
    pushes,
    removedSubscriptions: gone.length,
    ms: Date.now() - started,
  });
}
