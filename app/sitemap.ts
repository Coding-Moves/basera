import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { MetadataRoute } from "next";
import * as Sentry from "@sentry/nextjs";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";
import { canIndexSite, getSiteUrl } from "@/lib/site-url";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!canIndexSite()) return [];

  const siteUrl = getSiteUrl();
  const staticPages: MetadataRoute.Sitemap = [
    { url: new URL("/", siteUrl).toString(), changeFrequency: "weekly", priority: 1 },
    { url: new URL("/search", siteUrl).toString(), changeFrequency: "daily", priority: 0.9 },
    { url: new URL("/pricing", siteUrl).toString(), changeFrequency: "monthly", priority: 0.6 },
    { url: new URL("/privacy", siteUrl).toString(), changeFrequency: "yearly", priority: 0.2 },
    { url: new URL("/terms", siteUrl).toString(), changeFrequency: "yearly", priority: 0.2 },
  ];
  const config = getSupabasePublicConfig();
  if (!config) return staticPages;

  try {
    const supabase = createSupabaseClient<Database>(config.url, config.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const listings: { id: string; published_at: string | null }[] = [];
    for (let offset = 0; offset < 39995; offset += 1000) {
      const { data, error } = await supabase.from("active_listings")
        .select("id, published_at")
        .order("published_at", { ascending: false })
        .order("id", { ascending: true })
        .range(offset, Math.min(offset + 999, 39994));
      if (error) {
        Sentry.logger.warn("sitemap.listings_unavailable", { error_code: error.code ?? "unknown" });
        break;
      }
      listings.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }

    const listers: { profile_id: string; updated_at: string }[] = [];
    for (let offset = 0; offset < 10000; offset += 1000) {
      const { data, error } = await supabase.from("dealers")
        .select("profile_id, updated_at")
        .eq("status", "approved")
        .order("profile_id", { ascending: true })
        .range(offset, Math.min(offset + 999, 9999));
      if (error) {
        Sentry.logger.warn("sitemap.profiles_unavailable", { error_code: error.code ?? "unknown" });
        break;
      }
      listers.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }

    return [
      ...staticPages,
      ...listings.map((listing) => ({
        url: new URL(`/p/${listing.id}`, siteUrl).toString(),
        lastModified: listing.published_at ? new Date(listing.published_at) : undefined,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...listers.map((lister) => ({
        url: new URL(`/lister/${lister.profile_id}`, siteUrl).toString(),
        lastModified: new Date(lister.updated_at),
        changeFrequency: "weekly" as const,
        priority: 0.5,
      })),
    ];
  } catch {
    Sentry.logger.warn("sitemap.public_data_unavailable");
    return staticPages;
  }
}
