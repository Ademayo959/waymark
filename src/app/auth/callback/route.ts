import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { importFirstGoal } from "@/lib/first-goal";
import { safeNext } from "@/lib/safe-next";
import { getAuthClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/**
 * Landing point for Google sign-in, email confirmation and password reset links.
 * Handles both link styles Supabase can send:
 *  - `?code=` (PKCE, the default), exchanged for a session cookie.
 *  - `?token_hash=&type=` (custom email templates), verified directly. This
 *    style also works when the link is opened in a different browser.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const destination = safeNext(
    searchParams.get("next") ?? (type === "recovery" ? "/reset-password" : null),
  );
  const failed = destination === "/reset-password" ? "/forgot-password?error=link" : "/login?error=link";

  // Supabase redirects here with ?error= when a link is expired or invalid.
  if (searchParams.get("error")) {
    console.error("Auth callback error:", searchParams.get("error_code"), searchParams.get("error_description"));
    return NextResponse.redirect(`${origin}${failed}`);
  }

  const supabase = await getAuthClient();
  if (!supabase) return NextResponse.redirect(`${origin}/login`);

  let error: { code?: string; message: string } | null = null;
  if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }));
  } else {
    return NextResponse.redirect(`${origin}${failed}`);
  }

  if (error) {
    console.error("Auth callback failed:", error.code, error.message);
    return NextResponse.redirect(`${origin}${failed}`);
  }

  await importFirstGoal(supabase);
  return NextResponse.redirect(`${origin}${destination}`);
}
