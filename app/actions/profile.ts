"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { databaseErrorMessage } from "@/lib/errors";
import { normalizePhoneNumber } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120, "Use 120 characters or fewer."),
  phone: z.string().trim().max(16, "Enter a valid international phone number."),
  phoneCountry: z.string().length(2, "Choose a country code."),
  businessName: z.string().trim().max(160, "Use 160 characters or fewer."),
  about: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
});

export type ProfileFormState = { error: string | null; success: boolean };

export async function saveProfile(_previousState: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone") ?? "",
    phoneCountry: formData.get("phoneCountry") ?? "PK",
    businessName: formData.get("businessName") ?? "",
    about: formData.get("about") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the profile details and try again.", success: false };

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return { error: "Sign in again to update your profile.", success: false };

  const { data: ownLister, error: listerError } = await supabase.from("dealers").select("profile_id").eq("profile_id", auth.user.id).maybeSingle();
  if (listerError) return { error: "We could not load your property profile. Please try again.", success: false };
  if (ownLister && parsed.data.businessName.length < 2) return { error: "Your business name must be at least 2 characters.", success: false };
  if (ownLister && parsed.data.about.length < 20) return { error: "Add at least 20 characters about your homes so renters know what to expect.", success: false };
  const normalizedPhone = parsed.data.phone
    ? normalizePhoneNumber(parsed.data.phone, parsed.data.phoneCountry)
    : null;
  if ((ownLister || parsed.data.phone) && !normalizedPhone) {
    return { error: "Enter a valid phone number for the selected country.", success: false };
  }

  const { error } = await supabase.rpc("update_my_profile", {
    p_full_name: parsed.data.fullName,
    p_phone: normalizedPhone ?? "",
    p_business_name: ownLister ? parsed.data.businessName : null,
    p_about: ownLister ? parsed.data.about : null,
  });
  if (error) return { error: databaseErrorMessage(error.code, error.message), success: false };

  revalidatePath("/profile");
  revalidatePath("/dealer");
  return { error: null, success: true };
}
