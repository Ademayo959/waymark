"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { importFirstGoal } from "@/lib/first-goal";
import { getAuthClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

export type AuthState =
  | { status: "idle" }
  | { status: "check-email"; email: string }
  | { status: "sent"; message: string }
  | { status: "error"; message: string };

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "That email is too long.")
  .pipe(z.email("Enter a valid email address."));

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters for your password.")
  .max(72, "Keep your password under 72 characters.");

const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80, "Keep your name under 80 characters."),
  email,
  password: newPassword,
  goal: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => v || undefined),
});

const logInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password.").max(72),
});

const resetSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The passwords don't match." });

function unavailable(): AuthState {
  console.error("Auth: SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set.");
  return {
    status: "error",
    message:
      process.env.NODE_ENV === "development"
        ? "Supabase isn't configured. Add SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to .env.local and save the file."
        : "Accounts aren't available right now. Please try again later.",
  };
}

const rateLimited: AuthState = {
  status: "error",
  message: "Too many emails were sent. Wait a few minutes and try again.",
};

function isRateLimit(code: string | undefined) {
  return code === "over_email_send_rate_limit" || code === "over_request_rate_limit";
}

function isLocal(url: string) {
  return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(url);
}

/**
 * The origin used in email and OAuth links. In production a localhost
 * SITE_URL (copied from .env.local) is ignored, otherwise every confirmation
 * and reset link would send users to localhost.
 */
async function siteOrigin() {
  const configured = process.env.SITE_URL?.trim().replace(/\/$/, "");
  const prod = process.env.NODE_ENV === "production";
  if (configured && !(prod && isLocal(configured))) return configured;
  if (prod && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

function field(formData: FormData, name: string) {
  const v = formData.get(name);
  return typeof v === "string" ? v : "";
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email"),
    password: field(formData, "password"),
    goal: field(formData, "goal") || undefined,
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const supabase = await getAuthClient();
  if (!supabase) return unavailable();

  const { name, goal, ...credentials } = parsed.data;
  const { data, error } = await supabase.auth.signUp({
    ...credentials,
    options: {
      data: { full_name: name, ...(goal ? { first_goal: goal } : {}) },
      emailRedirectTo: `${await siteOrigin()}/auth/callback`,
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return { status: "error", message: "Choose a stronger password." };
    }
    if (isRateLimit(error.code)) return rateLimited;
    if (error.code === "user_already_exists") {
      return { status: "error", message: "We couldn't create that account. If it's yours, log in instead." };
    }
    console.error("Sign up failed:", error.code, error.message);
    return { status: "error", message: "We couldn't create your account. Please try again." };
  }

  // With email confirmation on, there's no session yet. Supabase also returns
  // no session for an already-registered email, so this message never reveals
  // whether an account exists.
  if (!data.session) return { status: "check-email", email: credentials.email };

  await importFirstGoal(supabase);
  redirect("/dashboard");
}

export async function resendConfirmation(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = email.safeParse(field(formData, "email"));
  if (!parsed.success) return { status: "error", message: "Enter a valid email address." };

  const supabase = await getAuthClient();
  if (!supabase) return unavailable();

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/callback` },
  });
  if (error) {
    if (isRateLimit(error.code)) return rateLimited;
    console.error("Resend confirmation failed:", error.code, error.message);
    return { status: "error", message: "We couldn't send the email. Please try again." };
  }
  return { status: "sent", message: "Sent. Check your inbox and spam folder." };
}

export async function logIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = logInSchema.safeParse({
    email: field(formData, "email"),
    password: field(formData, "password"),
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const supabase = await getAuthClient();
  if (!supabase) return unavailable();

  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { status: "check-email", email: parsed.data.email };
    }
    if (isRateLimit(error.code)) {
      return { status: "error", message: "Too many attempts. Wait a few minutes and try again." };
    }
    return { status: "error", message: "That email and password don't match." };
  }

  await importFirstGoal(supabase);
  redirect(safeNext(field(formData, "next")));
}

export async function continueWithGoogle(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await getAuthClient();
  if (!supabase) return unavailable();

  const next = safeNext(field(formData, "next"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) {
    console.error("Google sign-in failed:", error?.code, error?.message);
    return { status: "error", message: "Google sign-in isn't available right now." };
  }
  redirect(data.url);
}

export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = email.safeParse(field(formData, "email"));
  if (!parsed.success) return { status: "error", message: "Enter a valid email address." };

  const supabase = await getAuthClient();
  if (!supabase) return unavailable();

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/reset-password`,
  });
  if (error) {
    if (isRateLimit(error.code)) return rateLimited;
    console.error("Password reset request failed:", error.code, error.message);
    return { status: "error", message: "We couldn't send the email. Please try again." };
  }
  // Same reply whether or not the account exists.
  return {
    status: "sent",
    message: "If there's an account for that email, we've sent a link to reset your password.",
  };
}

export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = resetSchema.safeParse({
    password: field(formData, "password"),
    confirm: field(formData, "confirm"),
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const supabase = await getAuthClient();
  if (!supabase) return unavailable();

  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return { status: "error", message: "Your reset link has expired. Request a new one." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") {
      return { status: "error", message: "Choose a password you haven't used here before." };
    }
    if (error.code === "weak_password") {
      return { status: "error", message: "Choose a stronger password." };
    }
    console.error("Password update failed:", error.code, error.message);
    return { status: "error", message: "We couldn't update your password. Please try again." };
  }
  redirect("/dashboard");
}
