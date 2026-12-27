import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

function getConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

/**
 * Stateless client using the public (anon/publishable) key, for the waitlist.
 * Row-level security limits this key to inserting waitlist rows.
 */
export function getSupabase(): SupabaseClient | null {
  const config = getConfig();
  if (!config) return null;
  return createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Cookie-backed client for Supabase Auth. Works in Server Components (read
 * only), Server Actions and Route Handlers. Sessions live in cookies managed
 * by @supabase/ssr.
 */
export async function getAuthClient(): Promise<SupabaseClient | null> {
  const config = getConfig();
  if (!config) return null;
  const cookieStore = await cookies();

  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can't set cookies. That's safe to skip here
          // because src/proxy.ts refreshes the session cookies on every request.
        }
      },
    },
  });
}
