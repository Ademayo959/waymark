"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import {
  sendMessage,
  setGoalMode,
  startCheckIn,
  type ChatResult,
  type SentMessage,
} from "@/app/dashboard/check-ins/actions";
import { showError, toast } from "@/components/toast";
import { MODES, modeLabel, type Mode } from "@/lib/options";
import { getReads, getServerReads, markRead, subscribeReads } from "./read-store";

/* ---------- Types shared with the page ---------- */

export type ChatListItem = {
  id: string;
  title: string;
  mode: Mode;
  done: boolean;
  preview: string;
  lastFromYou: boolean;
  time: string;
  /** When the last message was sent (ISO), to compare with what's been read. */
  lastAt: string | null;
  /** Waymark's messages since your last reply. */
  unread: number;
};

export type ChatItem =
  | { kind: "message"; id: string; role: "user" | "assistant"; content: string; time: string; day: string; at: string }
  | { kind: "event"; id: string; content: string; time: string; day: string; at: string };

export type ChatView = {
  id: string;
  title: string;
  mode: Mode;
  progress: number;
  done: boolean;
  items: ChatItem[];
};

type LocalItem = ChatItem & { status?: "sending" | "failed" };

/* ---------- Small pieces ---------- */

const PHOTOS = ["/images/peakEnhanced.jpeg", "/images/deersEnhanced.jpeg", "/images/bgTreeEnhanced.jpeg", "/images/bgEnhanced.jpeg"];

/** Each goal gets a stable "profile photo", like a WhatsApp contact. */
function photoFor(id: string) {
  let h = 2166136261; // FNV-1a
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return PHOTOS[(h >>> 0) % PHOTOS.length];
}

function Avatar({ id, size }: { id: string; size: number }) {
  return (
    <Image
      src={photoFor(id)}
      alt=""
      width={size}
      height={size}
      sizes={`${size}px`}
      className="shrink-0 rounded-full object-cover"
      style={{ width: size, height: size }}
    />
  );
}

function Ticks({ state }: { state: "sending" | "sent" | "read" | "failed" }) {
  if (state === "sending") {
    return (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-label="Sending" role="img">
        <circle cx="8" cy="8" r="6" />
        <path d="M8 4.5V8l2.5 1.5" />
      </svg>
    );
  }
  if (state === "failed") {
    return (
      <span className="font-bold text-[#ea0038]" aria-label="Not sent">
        !
      </span>
    );
  }
  return (
    <svg
      width="16"
      height="11"
      viewBox="0 0 16 11"
      fill="currentColor"
      className={state === "read" ? "text-[#53bdeb]" : "text-[#8696a0]"}
      aria-label={state === "read" ? "Read" : "Delivered"}
      role="img"
    >
      <path d="M11.07.65a.6.6 0 0 1 .1.84L5.6 8.6a.6.6 0 0 1-.9.06L1.5 5.5a.6.6 0 1 1 .85-.85l2.7 2.7L10.23.75a.6.6 0 0 1 .84-.1z" />
      <path d="M15.07.65a.6.6 0 0 1 .1.84L9.6 8.6a.6.6 0 0 1-.9.06l-.9-.9a.6.6 0 1 1 .85-.85l.42.42L14.23.75a.6.6 0 0 1 .84-.1z" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </svg>
  );
}

/** Runs an action and toasts any error. */
async function run(fn: () => Promise<ChatResult>) {
  try {
    const res = await fn();
    if (res.status === "error") toast.error(res.message, { id: res.message });
    return res;
  } catch (error) {
    showError(error);
    return null;
  }
}

let localSeq = 0;
/** Ids and times for messages created in the browser. Called from event handlers only. */
function stamp() {
  localSeq += 1;
  return { id: `local-${localSeq}-${Date.now()}`, at: new Date().toISOString() };
}

function clock(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
}

/* ---------- App ---------- */

type Activity = { preview: string; lastFromYou: boolean; time: string; unread: number };

export function ChatApp({ chats, chat, demo }: { chats: ChatListItem[]; chat: ChatView | null; demo: boolean }) {
  // Latest activity per chat from this session, so the list updates without a reload.
  const [activity, setActivity] = useState<Record<string, Activity>>({});
  const reads = useSyncExternalStore(subscribeReads, getReads, getServerReads);
  const list = chats.map((c) => {
    const merged = { ...c, ...activity[c.id] };
    const read = c.id === chat?.id || (c.lastAt && reads[c.id] && reads[c.id] >= c.lastAt);
    return read ? { ...merged, unread: 0 } : merged;
  });

  // Opening a chat reads everything in it.
  const openId = chat?.id;
  const openLastAt = chat?.items.at(-1)?.at;
  useEffect(() => {
    if (openId) markRead(openId, openLastAt ?? new Date().toISOString());
  }, [openId, openLastAt]);

  return (
    <div className="flex h-[calc(100dvh-121px)] min-h-[480px] text-[#111b21] md:h-dvh">
      <ChatList chats={list} activeId={chat?.id} demo={demo} hidden={Boolean(chat)} />
      {chat ? (
        <Conversation
          key={chat.id}
          chat={chat}
          demo={demo}
          onActivity={(a) => setActivity((prev) => ({ ...prev, [chat.id]: a }))}
        />
      ) : (
        <NoChatSelected hasChats={chats.length > 0} />
      )}
    </div>
  );
}

/* ---------- Left: chat list ---------- */

type Filter = "all" | "unread" | "done";

function ChatList({
  chats,
  activeId,
  demo,
  hidden,
}: {
  chats: ChatListItem[];
  activeId?: string;
  demo: boolean;
  hidden: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const shown = chats.filter(
    (c) =>
      c.title.toLowerCase().includes(query.trim().toLowerCase()) &&
      (filter === "all" || (filter === "unread" ? c.unread > 0 : c.done)),
  );

  return (
    <section
      aria-label="Chats"
      className={`w-full flex-col border-r border-[#e9edef] bg-white md:flex md:w-[380px] md:shrink-0 ${hidden ? "hidden" : "flex"}`}
    >
      <header className="px-4 pt-5 md:pt-[30px]">
        <h1 className="text-[28px] leading-8 font-semibold tracking-[-0.05em]">Check-ins</h1>
        <label className="mt-3 flex h-10 items-center gap-3 rounded-full bg-[#f0f2f5] px-4 focus-within:ring-2 focus-within:ring-[#00a884]/40">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#54656f" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <span className="sr-only">Search chats</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            placeholder="Search"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-[#667781] focus:outline-none"
          />
        </label>
        <div role="group" aria-label="Filter chats" className="mt-3 flex gap-2 pb-2">
          {(
            [
              ["all", "All"],
              ["unread", "Unread"],
              ["done", "Done"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`h-8 rounded-full px-3 text-[14px] transition-colors ${
                filter === value ? "bg-[#d9fdd3] text-[#008069]" : "bg-[#f0f2f5] text-[#54656f] hover:bg-[#e9edef]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {demo && <p className="pb-2 text-[12px] text-[#667781]">Sample chats. Add your keys to talk for real.</p>}
      </header>

      {chats.length === 0 ? (
        <div className="px-4 pt-6 text-[15px] text-[#667781]">
          No goals yet.{" "}
          <Link href="/dashboard#add-goal" className="text-[#008069] underline underline-offset-2">
            Add one
          </Link>{" "}
          and its chat appears here.
        </div>
      ) : shown.length === 0 ? (
        <p className="px-4 pt-6 text-center text-[14px] text-[#667781]">No chats match.</p>
      ) : (
        <ul className="flex-1 overflow-y-auto">
          {shown.map((c) => (
            <li key={c.id}>
              <Link
                href={`/dashboard/check-ins?goal=${c.id}`}
                aria-current={c.id === activeId ? "true" : undefined}
                className={`flex items-center gap-3 pl-3 transition-colors ${
                  c.id === activeId ? "bg-[#f0f2f5]" : "hover:bg-[#f5f6f6]"
                }`}
              >
                <Avatar id={c.id} size={49} />
                <span className="flex min-w-0 flex-1 flex-col justify-center border-b border-[#e9edef] py-3 pr-4">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[17px] leading-[22px]">
                      {c.title}
                      {c.done && <span className="text-[#667781]"> ✓</span>}
                    </span>
                    <span className={`shrink-0 text-[12px] ${c.unread ? "font-medium text-[#00a884]" : "text-[#667781]"}`}>
                      {c.time}
                    </span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-1">
                    {c.lastFromYou && <Ticks state="read" />}
                    <span className={`truncate text-[14px] leading-5 ${c.unread ? "text-[#111b21]" : "text-[#667781]"}`}>
                      {c.preview}
                    </span>
                    {c.unread > 0 && (
                      <span className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#25d366] px-1.5 text-[12px] font-semibold text-white">
                        {c.unread}
                        <span className="sr-only"> unread</span>
                      </span>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function NoChatSelected({ hasChats }: { hasChats: boolean }) {
  return (
    <div className="hidden flex-1 flex-col items-center justify-center border-b-[6px] border-[#25d366] bg-[#f0f2f5] p-10 text-center md:flex">
      <Image src="/icons/icon-192.png" alt="" width={72} height={72} className="rounded-[18px]" />
      <p className="mt-6 text-[30px] leading-9 font-light tracking-[-0.03em] text-[#41525d]">Waymark Check-ins</p>
      <p className="mt-3 max-w-[420px] text-[14px] leading-5 text-[#667781]">
        {hasChats
          ? "Pick a goal to open its chat. When a check-in is due, Waymark messages you first, like a friend checking in."
          : "Add a goal and choose when we should ask about it. Its chat will appear here."}
      </p>
    </div>
  );
}

/* ---------- Right: conversation ---------- */

function Conversation({
  chat,
  demo,
  onActivity,
}: {
  chat: ChatView;
  demo: boolean;
  onActivity: (a: Activity) => void;
}) {
  const [extras, setExtras] = useState<LocalItem[]>([]);
  const [typing, setTyping] = useState(false);
  const [starting, startOpening] = useTransition();
  const [draft, setDraft] = useState("");
  const [progress, setProgress] = useState({ value: chat.progress, done: chat.done });
  const [atBottom, setAtBottom] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Server items, plus what happened here since, without duplicates after a refresh.
  const items = useMemo(() => {
    const ids = new Set(chat.items.map((i) => i.id));
    return [...chat.items, ...extras.filter((e) => !ids.has(e.id))] as LocalItem[];
  }, [chat.items, extras]);

  // A user message is "read" (blue ticks) once Waymark has replied after it.
  const lastReplyIndex = items.findLastIndex((i) => i.kind === "message" && i.role === "assistant");

  const scrollToBottom = (smooth = false) =>
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: smooth ? "smooth" : "instant" });

  useEffect(() => {
    if (atBottom) scrollToBottom(items.length > 0);
    // Only when something new arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, typing]);

  function addReply(reply: SentMessage) {
    setExtras((x) => [
      ...x,
      {
        kind: "message",
        id: reply.id,
        role: "assistant",
        content: reply.content,
        time: clock(reply.created_at),
        day: "Today",
        at: reply.created_at,
      },
    ]);
    onActivity({ preview: reply.content, lastFromYou: false, time: clock(reply.created_at), unread: 0 });
    markRead(chat.id, reply.created_at);
  }

  async function send(text: string, retryId?: string) {
    const created = stamp();
    const localId = retryId ?? created.id;
    const now = created.at;
    const pending: LocalItem = {
      kind: "message",
      id: localId,
      role: "user",
      content: text,
      time: clock(now),
      day: "Today",
      at: now,
      status: "sending",
    };
    setExtras((x) => (retryId ? x.map((i) => (i.id === retryId ? pending : i)) : [...x, pending]));
    onActivity({ preview: text, lastFromYou: true, time: clock(now), unread: 0 });
    setTyping(true);
    setAtBottom(true);

    const res = await run(() => sendMessage(chat.id, text));
    setTyping(false);

    // Swap the pending bubble for the saved one (or mark it failed).
    setExtras((x) =>
      x.map((i) =>
        i.id !== localId
          ? i
          : res?.sent
            ? { ...i, id: res.sent.id, status: undefined }
            : { ...i, status: "failed" as const },
      ),
    );
    if (res?.status !== "ok") return;
    if (res.reply) addReply(res.reply);
    if (res.change) {
      setExtras((x) => [
        ...x,
        { kind: "event", id: `change-${localId}`, content: res.change!, time: clock(now), day: "Today", at: now },
      ]);
      setProgress({ value: res.progress ?? progress.value, done: Boolean(res.done) || progress.done });
    }
  }

  function submit() {
    const text = draft.trim();
    if (!text || typing) return;
    setDraft("");
    void send(text);
    inputRef.current?.focus();
  }

  const status = typing ? "typing…" : progress.done ? "Goal done 🎉" : `${modeLabel(chat.mode)} mode · ${progress.value}%`;

  return (
    <section
      aria-label={`Chat about ${chat.title}`}
      className="fixed inset-0 z-40 flex min-w-0 flex-1 flex-col bg-[#efeae2] md:relative md:inset-auto md:z-auto"
    >
      {/* Header */}
      <header className="flex h-[60px] shrink-0 items-center gap-3 bg-[#f0f2f5] px-2 md:px-4">
        <Link
          href="/dashboard/check-ins"
          aria-label="Back to chats"
          className="flex size-10 items-center justify-center rounded-full text-[#54656f] hover:bg-black/5 md:hidden"
        >
          <BackIcon />
        </Link>
        <Avatar id={chat.id} size={40} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[16px] leading-[21px]">{chat.title}</h2>
          <p
            className={`truncate text-[13px] leading-[18px] ${typing ? "text-[#00a884]" : "text-[#667781]"}`}
            aria-live="polite"
          >
            {status}
          </p>
        </div>
        <ModePicker id={chat.id} mode={chat.mode} />
      </header>

      {/* Messages */}
      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 120);
        }}
        className="chat-wallpaper relative flex-1 overflow-y-auto px-[4%] py-3 md:px-[7%]"
      >
        <p className="mx-auto mb-3 max-w-[480px] rounded-[7.5px] bg-[#ffeecd] px-3 py-1.5 text-center text-[12.5px] leading-[18px] text-[#54656f] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]">
          🔒 Replies are written by AI in {modeLabel(chat.mode)} mode. Tell it how it&rsquo;s going and it updates your goal.
        </p>

        {items.length === 0 && (
          <div className="mx-auto mt-8 max-w-[320px] rounded-[7.5px] bg-white p-5 text-center shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]">
            <p className="text-[15px] leading-5">No check-ins yet. Waymark messages you when one is due, or say hi now.</p>
            <button
              type="button"
              disabled={starting || demo}
              onClick={() =>
                startOpening(async () => {
                  const res = await run(() => startCheckIn(chat.id));
                  if (res?.status === "ok" && res.reply) addReply(res.reply);
                })
              }
              className="mt-4 h-9 rounded-full bg-[#00a884] px-5 text-[14px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {starting ? "Starting…" : "Check in now"}
            </button>
          </div>
        )}

        <ol className="flex flex-col">
          {items.map((item, i) => {
            const prev = items[i - 1];
            const newDay = !prev || prev.day !== item.day;
            const firstOfGroup =
              item.kind === "message" &&
              (newDay || !prev || prev.kind !== "message" || prev.role !== item.role);
            return (
              <li key={item.id} className="contents">
                {newDay && (
                  <span className="sticky top-1 z-10 mx-auto my-2 rounded-[7.5px] bg-white px-3 py-1 text-[12.5px] text-[#54656f] uppercase shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]">
                    {item.day}
                  </span>
                )}
                {item.kind === "event" ? (
                  <span className="mx-auto my-1.5 max-w-[85%] rounded-[7.5px] bg-white/95 px-3 py-1 text-center text-[12.5px] text-[#54656f] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]">
                    📈 {item.content}
                  </span>
                ) : (
                  <Bubble
                    item={item}
                    tail={firstOfGroup}
                    state={
                      item.status === "sending"
                        ? "sending"
                        : item.status === "failed"
                          ? "failed"
                          : i < lastReplyIndex
                            ? "read"
                            : "sent"
                    }
                    onRetry={item.status === "failed" ? () => void send(item.content, item.id) : undefined}
                  />
                )}
              </li>
            );
          })}
          {typing && (
            <li className="mt-2 flex">
              <span className="relative ml-2 rounded-[7.5px] rounded-tl-none bg-white px-4 py-3 shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]">
                <Tail side="in" />
                <span className="typing-dots" aria-label="Waymark is typing" role="img">
                  <span />
                  <span />
                  <span />
                </span>
              </span>
            </li>
          )}
        </ol>
      </div>

      {!atBottom && (
        <button
          type="button"
          onClick={() => scrollToBottom(true)}
          aria-label="Scroll to latest message"
          className="absolute right-5 bottom-[78px] z-10 flex size-10 items-center justify-center rounded-full bg-white text-[#54656f] shadow-[0_1px_3px_rgba(11,20,26,0.25)] md:right-8"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex shrink-0 items-end gap-2 bg-[#f0f2f5] px-2 py-[7px] pb-[max(7px,env(safe-area-inset-bottom))] md:px-4"
      >
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <textarea
          ref={inputRef}
          id="chat-input"
          rows={1}
          value={draft}
          maxLength={2000}
          enterKeyHint="send"
          onChange={(e) => setDraft(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Type a message"
          className="field-sizing-content max-h-32 min-h-[42px] flex-1 resize-none rounded-[21px] bg-white px-4 py-[10px] text-[15px] leading-[22px] placeholder:text-[#667781] focus:outline-none"
        />
        <button
          type="submit"
          disabled={typing || !draft.trim()}
          aria-label="Send"
          className="flex size-[42px] shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M3.4 20.4l17.45-7.48a1 1 0 000-1.84L3.4 3.6a.99.99 0 00-1.39.91L2 9.12c0 .5.37.93.87.99L17 12 2.87 13.88c-.5.07-.87.5-.87 1l.01 4.61c0 .71.73 1.2 1.39.91z" />
          </svg>
        </button>
      </form>
    </section>
  );
}

/** The little notch on the first bubble of a group. */
function Tail({ side }: { side: "in" | "out" }) {
  return side === "in" ? (
    <svg className="absolute top-0 -left-2 text-white" width="8" height="13" viewBox="0 0 8 13" aria-hidden="true">
      <path fill="currentColor" d="M8 0H1.5C.4 0-.2 1.3.6 2.1L8 10V0z" />
    </svg>
  ) : (
    <svg className="absolute top-0 -right-2 text-[#d9fdd3]" width="8" height="13" viewBox="0 0 8 13" aria-hidden="true">
      <path fill="currentColor" d="M0 0h6.5c1.1 0 1.7 1.3.9 2.1L0 10V0z" />
    </svg>
  );
}

function Bubble({
  item,
  tail,
  state,
  onRetry,
}: {
  item: Extract<LocalItem, { kind: "message" }>;
  tail: boolean;
  state: "sending" | "sent" | "read" | "failed";
  onRetry?: () => void;
}) {
  const mine = item.role === "user";
  return (
    <span className={`flex ${mine ? "justify-end" : "justify-start"} ${tail ? "mt-2" : "mt-[2px]"}`}>
      <span
        className={`relative max-w-[85%] rounded-[7.5px] px-[9px] pt-[6px] pb-[8px] text-[14.5px] leading-[19px] break-words whitespace-pre-wrap shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] md:max-w-[65%] ${
          mine ? "bg-[#d9fdd3]" : "bg-white"
        } ${tail ? (mine ? "mr-2 rounded-tr-none" : "ml-2 rounded-tl-none") : mine ? "mr-2" : "ml-2"}`}
      >
        {tail && <Tail side={mine ? "out" : "in"} />}
        <span className="sr-only">{mine ? "You: " : "Waymark: "}</span>
        {item.content}
        {/* Spacer so the time never overlaps the last line, like WhatsApp. */}
        <span className={`inline-block ${mine ? "w-[68px]" : "w-[44px]"}`} aria-hidden="true" />
        <span className="absolute right-[7px] bottom-[4px] flex items-center gap-[3px] text-[11px] leading-[15px] text-[#667781]">
          {item.time}
          {mine && <Ticks state={state} />}
        </span>
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-1 block text-[12px] text-[#ea0038] underline">
            Not sent. Tap to retry
          </button>
        )}
      </span>
    </span>
  );
}

function ModePicker({ id, mode }: { id: string; mode: Mode }) {
  const [pending, start] = useTransition();
  return (
    <select
      value={mode}
      disabled={pending}
      aria-label="Who checks in on this goal"
      onChange={(e) => {
        const next = e.currentTarget.value;
        start(async () => {
          const res = await run(() => setGoalMode(id, next));
          if (res?.status === "ok") toast.success(`${modeLabel(next)} mode on`, { id: `mode-${id}` });
        });
      }}
      className="h-9 max-w-[140px] rounded-full border-0 bg-white px-3 text-[13px] text-[#111b21] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] focus:ring-2 focus:ring-[#00a884]/40 focus:outline-none disabled:opacity-60"
    >
      {MODES.map((m) => (
        <option key={m.value} value={m.value}>
          {m.label}
        </option>
      ))}
    </select>
  );
}
