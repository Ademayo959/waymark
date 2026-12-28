import "server-only";
import type { Goal, Viewer } from "@/lib/goals";

export type ChatMessage = {
  id: string;
  goal_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

/** `unread`: Waymark's messages since the user last replied, like WhatsApp's badge. */
export type ChatSummary = { goal: Goal; last: ChatMessage | null; unread: number };

/** Every goal that isn't paused, newest conversation first. */
export async function listChats(viewer: Viewer, goals: Goal[]): Promise<ChatSummary[]> {
  const open = goals.filter((g) => g.status !== "paused");
  let recent: ChatMessage[] = [];

  if (viewer.mode === "demo") {
    recent = open.flatMap((g) => demoMessages(g)).reverse();
  } else if (open.length > 0) {
    // Latest messages across this user's chats; RLS limits rows to them.
    const { data, error } = await viewer.supabase
      .from("chat_messages")
      .select("id,goal_id,role,content,created_at")
      .in(
        "goal_id",
        open.map((g) => g.id),
      )
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) console.error("listChats failed:", error.code, error.message);
    recent = (data ?? []) as ChatMessage[];
  }

  // `recent` is newest first: the first message per goal is the last one,
  // and Waymark's messages before the user's latest reply are unread.
  const last = new Map<string, ChatMessage>();
  const unread = new Map<string, number>();
  const replied = new Set<string>();
  for (const m of recent) {
    if (!last.has(m.goal_id)) last.set(m.goal_id, m);
    if (m.role === "user") replied.add(m.goal_id);
    else if (!replied.has(m.goal_id)) unread.set(m.goal_id, (unread.get(m.goal_id) ?? 0) + 1);
  }

  return open
    .map((goal) => ({ goal, last: last.get(goal.id) ?? null, unread: unread.get(goal.id) ?? 0 }))
    .sort((a, b) => {
      const ta = a.last ? +new Date(a.last.created_at) : 0;
      const tb = b.last ? +new Date(b.last.created_at) : 0;
      return tb - ta || +new Date(b.goal.created_at) - +new Date(a.goal.created_at);
    });
}

export async function listMessages(viewer: Viewer, goal: Goal): Promise<ChatMessage[]> {
  if (viewer.mode === "demo") return demoMessages(goal);
  const { data, error } = await viewer.supabase
    .from("chat_messages")
    .select("id,goal_id,role,content,created_at")
    .eq("goal_id", goal.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    console.error("listMessages failed:", error.code, error.message);
    return [];
  }
  return (data as ChatMessage[]).reverse();
}

/* ---------- Sample chats (no Supabase keys) ---------- */

function demoMessages(goal: Goal): ChatMessage[] {
  const t = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000).toISOString();
  const m = (i: number, role: ChatMessage["role"], content: string, minutesAgo: number): ChatMessage => ({
    id: `${goal.id}-${i}`,
    goal_id: goal.id,
    role,
    content,
    created_at: t(minutesAgo),
  });
  if (goal.id === "demo-run") {
    return [
      m(1, "assistant", "Hey Ada, how are you doing? How's the weekly jog coming along?", 95),
      m(2, "user", "Tired but I went! Did 2 km without stopping today", 90),
      m(3, "assistant", "That's real progress 🙌 Two weeks ago you stopped at 1 km. Same time next week, aim for 2.5?", 89),
    ];
  }
  if (goal.id === "demo-portfolio") {
    return [m(1, "assistant", "Hey you 🙂 no rush, just checking in. How's the portfolio feeling?", 60 * 26)];
  }
  if (goal.id === "demo-books") {
    return [m(1, "assistant", "Ada. Book check. You said four by now. How many?", 60 * 50)];
  }
  return [];
}
