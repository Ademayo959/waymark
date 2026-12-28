"use client";

/**
 * When each chat was last read on this device, like WhatsApp's read state.
 * Kept in localStorage; the server only knows which messages came after the
 * user's last reply.
 */

const KEY = "waymark:chat-read";
const listeners = new Set<() => void>();
let cache: Record<string, string> | null = null;
const EMPTY: Record<string, string> = {};

function load(): Record<string, string> {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    cache = {};
  }
  return cache!;
}

export function subscribeReads(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function getReads() {
  return load();
}

export function getServerReads() {
  return EMPTY;
}

/** Marks a chat read up to `at` (an ISO time). */
export function markRead(goalId: string, at: string) {
  const reads = load();
  if (reads[goalId] && reads[goalId] >= at) return;
  cache = { ...reads, [goalId]: at };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Private mode: read state lasts for this visit only.
  }
  listeners.forEach((l) => l());
}
