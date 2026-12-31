"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { DEMO_MESSAGE, requireSession } from "@/lib/session";
import { getAdminClient } from "@/lib/supabase/admin";

export type SettingsState = { status: "idle" | "ok" } | { status: "error"; message: string };

export async function updateName(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const parsed = z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(80, "Keep your name under 80 characters.")
    .safeParse(formData.get("name") ?? "");
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const s = await requireSession();
  if (!s) return { status: "error", message: DEMO_MESSAGE };
  const { error } = await s.supabase.auth.updateUser({ data: { full_name: parsed.data } });
  if (error) {
    console.error("updateName failed:", error.code, error.message);
    return { status: "error", message: "Couldn't save your name. Please try again." };
  }
  // Refresh the session so the new name is in the token straight away.
  await s.supabase.auth.refreshSession();
  refresh();
  return { status: "ok" };
}

/**
 * Permanently deletes the account. Goals, chats, history and push
 * subscriptions go with it (ON DELETE CASCADE). The user must type DELETE.
 */
export async function deleteAccount(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "DELETE") {
    return { status: "error", message: "Type DELETE to confirm." };
  }
  const s = await requireSession();
  if (!s) return { status: "error", message: DEMO_MESSAGE };
  const admin = getAdminClient();
  if (!admin) {
    console.error("deleteAccount: SUPABASE_SECRET_KEY is not set.");
    return { status: "error", message: "Account deletion isn't available right now. Email us and we'll do it." };
  }
  const { error } = await admin.auth.admin.deleteUser(s.userId);
  if (error) {
    console.error("deleteAccount failed:", error.code, error.message);
    return { status: "error", message: "Couldn't delete your account. Please try again." };
  }
  await s.supabase.auth.signOut();
  redirect("/?deleted=1");
}
