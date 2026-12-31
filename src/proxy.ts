import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Pages that need a signed-in user. */
const PROTECTED = ["/dashboard", "/reset-password"];
/** Pages only for signed-out visitors. */
const GUEST_ONLY = ["/login", "/signup", "/forgot-password"];

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Refreshes Supabase Auth cookies on each request and redirects between the
 * auth pages and the dashboard. Pages still check the user themselves; this
 * only saves a round trip.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  // Without Supabase the dashboard runs on sample data.
  if (!url || !key) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Verifies the session (locally, with asymmetric signing keys) and refreshes
  // the token when needed. Don't run code between creating the client and this call.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? data.claims : null;

  // Only redirect page loads. Server Actions (POST) expect an action response,
  // not an HTML page, so they check the session themselves.
  if (request.method !== "GET" && request.method !== "HEAD") return response;

  const { pathname, search } = request.nextUrl;
  let target: URL | null = null;
  if (!user && matches(pathname, PROTECTED)) {
    target = new URL(pathname === "/reset-password" ? "/forgot-password" : "/login", request.url);
    if (pathname !== "/reset-password") target.searchParams.set("next", pathname + search);
  } else if (user && matches(pathname, GUEST_ONLY)) {
    target = new URL("/dashboard", request.url);
  }
  if (!target) return response;

  // Keep any refreshed session cookies on the redirect.
  const redirect = NextResponse.redirect(target);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: [
    // Skip static files, images and PWA files.
    "/((?!api/cron|opengraph-image|twitter-image|_next/static|_next/image|images/|brand/|icons/|icon.png|apple-icon.png|favicon.ico|manifest.webmanifest|sw.js|offline.html).*)",
  ],
};
