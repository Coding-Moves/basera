"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { databaseErrorMessage } from "@/lib/errors";
import type { Database } from "@/lib/supabase/database.types";

export async function requestListingContact(listingId: string, kind: "call" | "whatsapp", phone: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("request_listing_contact", {
    p_listing_id: listingId,
    p_kind: kind,
    p_phone: phone,
  });
  if (error) return { phone: null, error: databaseErrorMessage(error.code, error.message) };
  revalidatePath("/dealer");
  revalidatePath("/visits");
  return { phone: data, error: null };
}

export async function reportListingProblem(listingId: string, reason: Database["public"]["Tables"]["reports"]["Row"]["reason"], note: string) {
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return { error: "Sign in with a renter account to send a report.", loginRequired: true };

  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
  if (profileError || profile?.role !== "tenant") return { error: "Sign in with a renter account to send a report.", loginRequired: false };

  const { error } = await supabase.from("reports").insert({ listing_id: listingId, reporter_id: auth.user.id, reason, note: note.trim() || null });
  if (error) return { error: databaseErrorMessage(error.code, error.message), loginRequired: false };
  revalidatePath(`/p/${listingId}`);
  return { error: null, loginRequired: false };
}
