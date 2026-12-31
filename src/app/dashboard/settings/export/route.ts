import { NextResponse } from "next/server";
import { requireSession } from "@/lib/session";

/** Downloads everything Waymark stores about the signed-in user, as JSON. */
export async function GET() {
  const s = await requireSession();
  if (!s) return NextResponse.json({ error: "Sample data only" }, { status: 404 });

  const [goals, events, messages] = await Promise.all([
    s.supabase.from("goals").select("*").order("created_at"),
    s.supabase.from("goal_events").select("*").order("created_at"),
    s.supabase.from("chat_messages").select("*").order("created_at"),
  ]);
  const failed = [goals, events, messages].find((r) => r.error);
  if (failed?.error) {
    console.error("export failed:", failed.error.message);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }

  const body = JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      account: { id: s.userId, email: s.email, name: s.name },
      goals: goals.data,
      goal_history: events.data,
      check_in_messages: messages.data,
    },
    null,
    2,
  );
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="waymark-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
