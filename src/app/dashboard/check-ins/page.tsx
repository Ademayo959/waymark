import { Suspense } from "react";
import { ChatApp, type ChatItem, type ChatListItem, type ChatView } from "@/components/dashboard/chat";
import { listChats, listMessages } from "@/lib/chat";
import { getViewer, listEvents, listGoals } from "@/lib/goals";
import { format, toInputs } from "@/lib/time";

export const metadata = { title: "Check-ins" };

export default function CheckInsPage(props: PageProps<"/dashboard/check-ins">) {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <CheckIns searchParams={props.searchParams} />
    </Suspense>
  );
}

function dayLabel(iso: string, tz: string, now: Date) {
  const day = toInputs(iso, tz).date;
  if (day === toInputs(now, tz).date) return "Today";
  if (day === toInputs(new Date(now.getTime() - 86_400_000), tz).date) return "Yesterday";
  if (now.getTime() - new Date(iso).getTime() < 6 * 86_400_000) return format(iso, tz, { weekday: "long" });
  return format(iso, tz, { day: "numeric", month: "long", year: "numeric" });
}

/** WhatsApp-style time in the list: time today, "Yesterday", weekday, or a date. */
function listTime(iso: string, tz: string, now: Date) {
  const label = dayLabel(iso, tz, now);
  if (label === "Today") return format(iso, tz, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  if (/^\d/.test(label)) return format(iso, tz, { day: "2-digit", month: "2-digit", year: "numeric" });
  return label;
}

async function CheckIns({ searchParams }: { searchParams: PageProps<"/dashboard/check-ins">["searchParams"] }) {
  const params = await searchParams;
  const viewer = await getViewer();
  const goals = await listGoals(viewer);
  const chats = await listChats(viewer, goals);
  const { tz } = viewer;
  const now = new Date();

  const requested = typeof params.goal === "string" ? params.goal : undefined;
  const selected = chats.find((c) => c.goal.id === requested)?.goal;
  const [messages, events] = selected
    ? await Promise.all([listMessages(viewer, selected), listEvents(viewer, selected.id)])
    : [[], []];

  const list: ChatListItem[] = chats.map(({ goal, last, unread }) => ({
    id: goal.id,
    title: goal.title,
    mode: goal.mode,
    done: goal.status === "done",
    preview: last?.content ?? "Tap to start your first check-in",
    lastFromYou: last?.role === "user",
    time: last ? listTime(last.created_at, tz, now) : "",
    lastAt: last?.created_at ?? null,
    unread,
  }));

  let view: ChatView | null = null;
  if (selected) {
    const time = (iso: string) => format(iso, tz, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    // Only show goal updates from the conversation's time span, so old
    // history doesn't crowd the chat.
    const since = messages[0]?.created_at ?? now.toISOString();
    const items: ChatItem[] = [
      ...messages.map(
        (m): ChatItem => ({
          kind: "message",
          id: m.id,
          role: m.role,
          content: m.content,
          time: time(m.created_at),
          day: dayLabel(m.created_at, tz, now),
          at: m.created_at,
        }),
      ),
      ...events
        .filter((e) => e.created_at >= since)
        .map(
          (e): ChatItem => ({
            kind: "event",
            id: `event-${e.id}`,
            content: e.note,
            time: time(e.created_at),
            day: dayLabel(e.created_at, tz, now),
            at: e.created_at,
          }),
        ),
    ].sort((a, b) => a.at.localeCompare(b.at));

    view = {
      id: selected.id,
      title: selected.title,
      mode: selected.mode,
      progress: selected.progress,
      done: selected.status === "done",
      items,
    };
  }

  return <ChatApp chats={list} chat={view} demo={viewer.mode === "demo"} />;
}

function ChatSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your check-ins" className="flex h-[calc(100dvh-121px)] animate-pulse md:h-dvh">
      <div className="w-full border-r border-[#e9edef] bg-white p-4 md:w-[380px]">
        <div className="h-8 w-36 rounded bg-[#f0f2f5]" />
        <div className="mt-4 h-9 rounded-full bg-[#f0f2f5]" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="mt-5 flex gap-3">
            <div className="size-[49px] rounded-full bg-[#f0f2f5]" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-4 w-2/3 rounded bg-[#f0f2f5]" />
              <div className="h-3 w-full rounded bg-[#f0f2f5]" />
            </div>
          </div>
        ))}
      </div>
      <div className="chat-wallpaper hidden flex-1 md:block" />
    </div>
  );
}
