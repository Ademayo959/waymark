import type { MetadataRoute } from "next";
import { publicSite } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = publicSite();
  return ["/", "/how-it-works", "/waitlist", "/signup", "/login"].map((path) => ({ url: `${base}${path}` }));
}
