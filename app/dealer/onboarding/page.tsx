import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { DealerOnboardingForm } from "@/components/dealer-onboarding-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function DealerOnboardingPage() {
  const { user } = await requireRole("dealer");
  const supabase = await createClient();
  const { data: dealer } = await supabase.from("dealers").select("profile_id").eq("profile_id", user.id).maybeSingle();
  if (dealer) redirect("/dealer");
  return <main className="min-h-screen text-ink"><SiteHeader /><div className="site-shell py-10"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Owner and dealer setup</p><h1 className="mt-3 text-4xl font-extrabold tracking-tight">Tell renters who they’ll be meeting</h1><p className="mt-3 leading-7 text-muted">Create your Basera profile. Your listings remain private drafts until the account review is complete.</p><DealerOnboardingForm /></div></div></main>;
}
