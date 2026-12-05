import type { MetadataRoute } from "next";
import { canIndexSite, getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  if (!canIndexSite()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/search", "/p/", "/lister/", "/pricing", "/privacy", "/terms"],
      disallow: ["/admin", "/api", "/auth", "/dealer", "/login", "/profile", "/saved", "/visits"],
    },
    sitemap: new URL("/sitemap.xml", getSiteUrl()).toString(),
  };
}
