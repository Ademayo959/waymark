"use server";

import { z } from "zod";
import { getSupabase } from "@/lib/supabase/server";

export type WaitlistState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; message: string };

const schema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "That email is too long.")
    .pipe(z.email("Enter a valid email address.")),
  firstGoal: z
    .string()
    .trim()
    .max(200, "Keep your goal under 200 characters.")
    .optional()
    .transform((value) => (value ? value : null)),
});

export async function joinWaitlist(
  _prev: WaitlistState,
  formData: FormData,
): Promise<WaitlistState> {
  // Honeypot: real people never see or fill this field.
  if (formData.get("company")) return { status: "success" };

  const parsed = schema.safeParse({
    email: formData.get("email") ?? "",
    firstGoal: formData.get("firstGoal") ?? undefined,
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0].message };
  }

  const supabase = getSupabase();
  if (!supabase) {
    console.error("Waitlist: SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set.");
    return {
      status: "error",
      message: "The waitlist isn't available right now. Please try again later.",
    };
  }

  const { error } = await supabase.from("waitlist").insert({
    email: parsed.data.email,
    first_goal: parsed.data.firstGoal,
  });

  // 23505 = unique violation. Treat repeat signups as success so the form
  // doesn't reveal which emails are already on the list.
  if (error && error.code !== "23505") {
    console.error("Waitlist insert failed:", error.code, error.message);
    return {
      status: "error",
      message: "Something went wrong. Please try again.",
    };
  }

  return { status: "success" };
}
