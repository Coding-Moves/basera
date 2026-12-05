const DEFAULT_SITE_URL = "https://basera-rho.vercel.app";

export function getSiteUrl(): URL {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL;
  const url = new URL(configuredUrl);
  if (url.protocol !== "https:" && process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_SITE_URL must use HTTPS in production.");
  }
  return new URL(url.origin);
}

export function canIndexSite(): boolean {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview" || !configuredUrl) return false;

  try {
    return !new URL(configuredUrl).hostname.endsWith(".vercel.app");
  } catch {
    return false;
  }
}

export function absoluteSiteUrl(path: string): string {
  return new URL(path, getSiteUrl()).toString();
}
