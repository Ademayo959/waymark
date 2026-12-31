import type { MetadataRoute } from "next";
import { publicSite } from "@/lib/site";

// Link-preview crawlers (WhatsApp, LinkedIn, X) check this before fetching.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/api/", "/auth/"] }],
    sitemap: `${publicSite()}/sitemap.xml`,
  };
}
