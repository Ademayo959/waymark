/**
 * Returns `next` only if it's a same-site path, so redirects after login
 * can't be pointed at another site. Falls back to the dashboard.
 */
export function safeNext(next: string | null | undefined, fallback = "/dashboard") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}
