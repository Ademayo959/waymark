import "server-only";
import { sendNotification, setVapidDetails } from "web-push";

export type PushPayload = { title: string; body: string; url: string; tag?: string };
export type StoredSubscription = { endpoint: string; p256dh: string; auth: string };

let ready: boolean | undefined;
function configure() {
  if (ready !== undefined) return ready;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:hello@waymark.app";
  ready = Boolean(publicKey && privateKey);
  if (ready) setVapidDetails(subject, publicKey!, privateKey!);
  return ready;
}

/** The public VAPID key the browser needs to subscribe. Not secret. */
export function vapidPublicKey() {
  return process.env.VAPID_PUBLIC_KEY ?? null;
}

/**
 * Sends one notification. Returns "gone" when the browser has dropped the
 * subscription, so the caller can delete it.
 */
export async function sendPush(sub: StoredSubscription, payload: PushPayload): Promise<"sent" | "gone" | "failed"> {
  if (!configure()) return "failed";
  try {
    await sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60 * 12, urgency: "normal" },
    );
    return "sent";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return "gone";
    console.error("Push failed:", status, (error as Error).message);
    return "failed";
  }
}
