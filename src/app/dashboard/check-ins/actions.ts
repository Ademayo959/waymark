"use server";

import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { refresh } from "next/cache";
import { z } from "zod";
import { AiError, checkInReply, openingMessage, type GoalContext } from "@/lib/ai";
import { MODE_VALUES } from "@/lib/options";
import { DEMO_MESSAGE, requireSession } from "@/lib/session";

export type SentMessage = { id: string; content: string; created_at: string };

export type ChatResult =
  | {
      status: "ok";
      /** The user's message as saved, so the client can match it later. */
      sent?: SentMessage;
      reply?: SentMessage;
      /** What changed on the goal, shown as a chip in the chat. */
      change?: string;
      progress?: number;
      done?: boolean;
    }
  | { status: "error"; message: string; sent?: SentMessage };

const goalId = z.string().uuid();
const GOAL_FIELDS = "id,title,done_means,status,progress,frequency,mode,next_checkin_at";

type GoalRow = GoalContext & { id: string; status: string };

function fail(message: string, sent?: SentMessage): ChatResult {
  return { status: "error", message, sent };
}

/**
 * Sends the user's message and returns the reply. Built for speed: the goal
 * and history load together, the user's message saves while Gemini writes the
 * reply, and the reply and any goal updates are saved after the response.
 */
export async function sendMessage(id: string, text: string): Promise<ChatResult> {
  const content = typeof text === "string" ? text.trim() : "";
  if (!goalId.safeParse(id).success) return fail("That chat doesn't exist.");
  if (!content) return fail("Type a message first.");
  if (content.length > 2000) return fail("Keep messages under 2,000 characters.");

  const s = await requireSession();
  if (!s) return fail(DEMO_MESSAGE);

  // Shares the free Gemini quota fairly: at most 20 messages per user per 10 minutes.
  const { count } = await s.supabase
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("role", "user")
    .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString());
  if ((count ?? 0) >= 20) return fail("That's a lot of messages. Take a breather and try again in a few minutes.");

  const [{ data: goal }, { data: recent }] = await Promise.all([
    s.supabase.from("goals").select(GOAL_FIELDS).eq("id", id).maybeSingle<GoalRow>(),
    s.supabase
      .from("chat_messages")
      .select("role,content")
      .eq("goal_id", id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  if (!goal) return fail("That chat doesn't exist.");

  const history = [
    ...((recent ?? []) as { role: "user" | "assistant"; content: string }[]).reverse(),
    { role: "user" as const, content },
  ];
  const sent: SentMessage = { id: randomUUID(), content, created_at: new Date().toISOString() };

  const [saved, answer] = await Promise.allSettled([
    s.supabase.from("chat_messages").insert({ id: sent.id, goal_id: id, role: "user", content, created_at: sent.created_at }),
    checkInReply({ goal, name: s.name, tz: s.tz, history }),
  ]);

  const savedOk = saved.status === "fulfilled" && !saved.value.error;
  if (!savedOk) {
    console.error("sendMessage insert failed:", saved.status === "fulfilled" ? saved.value.error?.message : saved.reason);
    return fail("Couldn't send that. Please try again.");
  }
  if (answer.status === "rejected") {
    const error = answer.reason;
    return fail(error instanceof AiError ? error.message : "Couldn't get a reply. Please try again.", sent);
  }

  const result = answer.value;
  const reply: SentMessage = { id: randomUUID(), content: result.reply, created_at: new Date().toISOString() };

  let change: string | undefined;
  let progress: number | undefined;
  let done: boolean | undefined;
  let goalUpdate: Record<string, unknown> | null = null;
  let note: string | null = null;
  if (result.completed && goal.status !== "done") {
    goalUpdate = { status: "done", progress: 100 };
    note = result.note ?? "Finished it, said so in a check-in";
    change = "Goal marked done";
    progress = 100;
    done = true;
  } else if (result.progress !== null && result.progress !== goal.progress) {
    goalUpdate = { progress: result.progress };
    note = (result.note ?? "Updated in a check-in").slice(0, 300);
    change = `Progress ${goal.progress}% → ${result.progress}%`;
    progress = result.progress;
  }

  // Save after responding, so the user sees the reply sooner. RLS keeps
  // these writes to their own goal.
  after(async () => {
    const writes: PromiseLike<{ error: { message: string } | null }>[] = [
      s.supabase
        .from("chat_messages")
        .insert({ id: reply.id, goal_id: id, role: "assistant", content: reply.content, created_at: reply.created_at }),
    ];
    if (goalUpdate) {
      writes.push(s.supabase.from("goals").update(goalUpdate).eq("id", id));
      writes.push(s.supabase.from("goal_events").insert({ goal_id: id, note: note! }));
    }
    for (const r of await Promise.all(writes)) if (r.error) console.error("sendMessage save failed:", r.error.message);
  });

  return { status: "ok", sent, reply, change, progress, done };
}

/** Starts a check-in now: the assistant sends the first message. */
export async function startCheckIn(id: string): Promise<ChatResult> {
  if (!goalId.safeParse(id).success) return fail("That chat doesn't exist.");
  const s = await requireSession();
  if (!s) return fail(DEMO_MESSAGE);

  const { data: goal } = await s.supabase.from("goals").select(GOAL_FIELDS).eq("id", id).maybeSingle<GoalRow>();
  if (!goal) return fail("That chat doesn't exist.");

  const reply: SentMessage = {
    id: randomUUID(),
    content: await openingMessage({ goal, name: s.name, tz: s.tz }),
    created_at: new Date().toISOString(),
  };
  const { error } = await s.supabase
    .from("chat_messages")
    .insert({ id: reply.id, goal_id: id, role: "assistant", content: reply.content, created_at: reply.created_at });
  if (error) {
    console.error("startCheckIn failed:", error.code, error.message);
    return fail("Couldn't start the check-in. Please try again.");
  }
  return { status: "ok", reply };
}

/** Chooses who checks in on this goal: soft, normal or strict father. */
export async function setGoalMode(id: string, mode: string): Promise<ChatResult> {
  const parsed = z.object({ id: goalId, mode: z.enum(MODE_VALUES) }).safeParse({ id, mode });
  if (!parsed.success) return fail("Pick a mode.");
  const s = await requireSession();
  if (!s) return fail(DEMO_MESSAGE);
  const { error } = await s.supabase.from("goals").update({ mode: parsed.data.mode }).eq("id", id);
  if (error) {
    console.error("setGoalMode failed:", error.code, error.message);
    return fail("Couldn't change the mode. Please try again.");
  }
  refresh();
  return { status: "ok" };
}
