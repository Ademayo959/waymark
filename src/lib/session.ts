import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAuthClient } from "@/lib/supabase/server";
import { safeTimeZone } from "@/lib/time";

export const DEMO_MESSAGE = "This is sample data. Add your Supabase keys to save changes.";

export type Session = { supabase: SupabaseClient; userId: string; email: string; name: string; tz: string };

export function firstName(meta: Record<string, unknown> | undefined, email?: string) {
  const full = String(meta?.full_name ?? meta?.name ?? "").trim();
  return full.split(/\s+/)[0] || email?.split("@")[0] || "there";
}

/**
 * The signed-in user, verified from the session token. `getClaims()` checks
 * the token's signature locally when the project uses asymmetric signing keys
 * (no network round trip); otherwise it asks Supabase Auth, like getUser().
 */
export async function verifiedUser(supabase: SupabaseClient) {
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    meta: (claims.user_metadata ?? {}) as Record<string, unknown>,
  };
}

/**
 * The signed-in user for a Server Action, or null in demo mode (no Supabase
 * keys). Redirects to /login when there's no session.
 */
export async function requireSession(): Promise<Session | null> {
  const [supabase, cookieStore] = await Promise.all([getAuthClient(), cookies()]);
  if (!supabase) return null;
  const user = await verifiedUser(supabase);
  if (!user) redirect("/login");
  return {
    supabase,
    userId: user.id,
    email: user.email,
    name: firstName(user.meta, user.email),
    tz: safeTimeZone(cookieStore.get("tz")?.value),
  };
}
