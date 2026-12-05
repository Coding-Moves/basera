"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { databaseErrorMessage } from "@/lib/errors";
import { normalizeInternationalPhoneNumber } from "@/lib/phone";
import type { Database } from "@/lib/supabase/database.types";
import { z } from "zod";

const listingContactSchema = z.object({
  listingId: z.string().uuid(),
  kind: z.enum(["call", "whatsapp"]),
  phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/),
});

const listingReportSchema = z.object({
  listingId: z.string().uuid(),
  reason: z.enum(["already_rented", "photos_mismatch", "wrong_price", "fake_dealer", "other"]),
  note: z.string().trim().max(1500),
});

export async function requestListingContact(listingId: string, kind: "call" | "whatsapp", phone: string) {
  const input = listingContactSchema.safeParse({ listingId, kind, phone });
  const normalizedPhone = input.success ? normalizeInternationalPhoneNumber(input.data.phone) : null;
  if (!input.success || !normalizedPhone) {
    return { phone: null, error: "Enter a valid phone number before contacting this owner." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("request_listing_contact", {
    p_listing_id: input.data.listingId,
    p_kind: input.data.kind,
    p_phone: normalizedPhone,
  });
  if (error) return { phone: null, error: databaseErrorMessage(error.code) };
  revalidatePath("/dealer");
  revalidatePath("/visits");
  return { phone: data, error: null };
}

export async function reportListingProblem(listingId: string, reason: Database["public"]["Tables"]["reports"]["Row"]["reason"], note: string) {
  const input = listingReportSchema.safeParse({ listingId, reason, note });
  if (!input.success) return { error: "Check the report details and try again.", loginRequired: false };

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return { error: "Sign in to send a report.", loginRequired: true };

  const { error } = await supabase.from("reports").insert({ listing_id: input.data.listingId, reporter_id: auth.user.id, reason: input.data.reason, note: input.data.note || null });
  if (error) return { error: databaseErrorMessage(error.code), loginRequired: false };
  revalidatePath(`/p/${listingId}`);
  return { error: null, loginRequired: false };
}
