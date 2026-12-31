/** The live site, used when SITE_URL isn't set. */
export const DEFAULT_SITE = "https://waymark-anp.vercel.app";

export function isLocalUrl(url: string) {
  return /^(https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(url);
}

/**
 * SITE_URL, cleaned up: adds https:// if the scheme is missing and upgrades
 * http:// to https:// for real domains (link previews and email links break on
 * redirects). Returns null if unset.
 */
export function configuredSite(): string | null {
  let url = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  if (!url) return null;
  if (!/^https?:\/\//i.test(url)) url = `${isLocalUrl(url) ? "http" : "https"}://${url}`;
  if (!isLocalUrl(url)) url = url.replace(/^http:\/\//i, "https://");
  return url;
}

/** Absolute base for share images and canonical URLs. Never localhost. */
export function publicSite() {
  const url = configuredSite();
  return url && !isLocalUrl(url) ? url : DEFAULT_SITE;
}
