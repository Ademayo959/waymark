import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Client with the Supabase secret (service-role) key. It bypasses row-level
 * security, so only use it in trusted server jobs (the daily reminder cron),
 * never with user-supplied filters, and never send it to the browser.
 */
export function getAdminClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
