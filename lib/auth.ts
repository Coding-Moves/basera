import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type AppProfile = Pick<Database["public"]["Tables"]["profiles"]["Row"], "id" | "is_admin" | "full_name" | "phone" | "avatar_url" | "created_at" | "updated_at">;
export type ListerContext = Pick<Database["public"]["Tables"]["dealers"]["Row"], "profile_id" | "business_name" | "kind" | "status">;

export function safeNextPath(value: string | null | undefined, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/auth/") || value.includes("\\")) {
    return fallback;
  }
  return value;
}

export async function getPostAuthDestination(userId: string, requestedPath?: string | null): Promise<string> {
  const nextPath = safeNextPath(requestedPath);
  if (nextPath !== "/") return nextPath;

  const [profile, listers] = await Promise.all([getProfile(userId), getListerContexts(userId)]);
  if (profile?.is_admin) return "/admin";
  if (listers.length) return "/dealer";
  return "/search";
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
    .select("id, is_admin, full_name, phone, avatar_url, created_at, updated_at")
    .eq("id", id)
    .maybeSingle();

  return error ? null : data;
}

export async function requireUser(nextPath = "/") {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(safeNextPath(nextPath))}`);
  return user;
}

export async function getListerContexts(userId: string): Promise<ListerContext[]> {
  const supabase = await createClient();
  const [{ data: ownProfile }, { data: memberships }] = await Promise.all([
    supabase.from("dealers").select("profile_id").eq("profile_id", userId).maybeSingle(),
    supabase.from("dealer_members").select("dealer_id").eq("profile_id", userId),
  ]);
  const dealerIds = [...new Set([
    ...(ownProfile ? [ownProfile.profile_id] : []),
    ...(memberships ?? []).map((membership) => membership.dealer_id),
  ])];
  if (!dealerIds.length) return [];
  const { data } = await supabase
    .from("dealers")
    .select("profile_id, business_name, kind, status")
    .in("profile_id", dealerIds)
    .order("business_name");
  return data ?? [];
}

export async function requireLister() {
  const user = await requireUser();
  const listers = await getListerContexts(user.id);
  if (!listers.length) redirect("/dealer/onboarding");
  return { user, listers };
}

export async function requireAdmin() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile?.is_admin) redirect("/search");
  return { user, profile };
}
