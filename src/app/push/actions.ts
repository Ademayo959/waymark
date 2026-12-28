"use server";

import { z } from "zod";
import { requireSession } from "@/lib/session";

const subscription = z.object({
  endpoint: z.string().url().max(1000).startsWith("https://"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

/** Saves this device's push subscription for the signed-in user. */
export async function savePushSubscription(input: unknown): Promise<{ ok: boolean }> {
  const parsed = subscription.safeParse(input);
  if (!parsed.success) return { ok: false };
  const s = await requireSession();
  if (!s) return { ok: false };
  const { endpoint, keys } = parsed.data;
  const { error } = await s.supabase
    .from("push_subscriptions")
    .upsert({ user_id: s.userId, endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: "user_id,endpoint" });
  if (error) console.error("savePushSubscription failed:", error.code, error.message);
  return { ok: !error };
}

/** Forgets this device, e.g. when the user turns reminders off. */
export async function removePushSubscription(endpoint: unknown): Promise<{ ok: boolean }> {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return { ok: false };
  const s = await requireSession();
  if (!s) return { ok: false };
  const { error } = await s.supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  return { ok: !error };
}
