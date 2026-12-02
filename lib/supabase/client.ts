"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "./config";

export function createClient() {
  const config = getSupabasePublicConfig();
  if (!config) {
    throw new Error("Supabase is not configured. Copy .env.example to .env.local first.");
  }

  return createBrowserClient(config.url, config.anonKey);
}
