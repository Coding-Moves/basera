import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type AppRole = Database["public"]["Enums"]["user_role"];
export type AppProfile = Database["public"]["Tables"]["profiles"]["Row"];

export function homeForRole(role: AppRole): string {
  if (role === "dealer") return "/dealer";
  if (role === "admin") return "/admin";
  return "/";
}

export function safeNextPath(value: string | null | undefined, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}

export async function getSessionUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user;
}

export async function getProfile(userId?: string): Promise<AppProfile | null> {
  const supabase = await createClient();
  let id = userId;

  if (!id) {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    id = data.user.id;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, role, full_name, phone, avatar_url, created_at, updated_at")
    .eq("id", id)
    .maybeSingle();

  return error ? null : data;
}

export async function requireUser(nextPath = "/") {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(safeNextPath(nextPath))}`);
  return user;
}

export async function requireRole(role: AppRole) {
  const user = await requireUser();
  const profile = await getProfile(user.id);

  if (!profile?.role) redirect("/welcome");
  if (profile.role !== role) redirect(homeForRole(profile.role));

  return { user, profile };
}
