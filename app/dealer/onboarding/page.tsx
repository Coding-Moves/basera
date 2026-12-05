import Link from "next/link";
import { ArrowLeft, Building2, Check } from "lucide-react";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { DealerOnboardingForm } from "@/components/dealer-onboarding-form";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CnicVerificationResult } from "@/lib/kyc/types";

export default async function DealerOnboardingPage() {
  const user = await requireUser("/dealer/onboarding");
  const supabase = await createClient();
  const [{ data: dealer }, { data: profile }, { data: verification }] = await Promise.all([
    supabase.from("dealers").select("profile_id").eq("profile_id", user.id).maybeSingle(),
    supabase.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle(),
    supabase.from("cnic_verifications").select("cnic_number, full_name, father_name, date_of_birth, gender, current_address, permanent_address, front_storage_path, back_storage_path, portrait_storage_path").eq("profile_id", user.id).maybeSingle(),
  ]);
  if (dealer) redirect("/dealer");

  let initialVerification: CnicVerificationResult | null = null;
  if (verification) {
    const { data: portrait } = await supabase.storage.from("verification-docs").createSignedUrl(verification.portrait_storage_path, 3600);
    if (portrait?.signedUrl) {
      initialVerification = {
        frontStoragePath: verification.front_storage_path,
        backStoragePath: verification.back_storage_path,
        portraitStoragePath: verification.portrait_storage_path,
        portraitUrl: portrait.signedUrl,
        fields: {
          cnicNumber: verification.cnic_number,
          fullName: verification.full_name ?? "",
          fatherName: verification.father_name ?? "",
          dateOfBirth: verification.date_of_birth ?? "",
          gender: verification.gender ?? "",
          currentAddress: verification.current_address ?? "",
          permanentAddress: verification.permanent_address ?? "",
        },
      };
    }
  }

  return <main className="min-h-screen text-ink">
    <SiteHeader />
    <div className="site-shell py-7 sm:py-10">
      <Link className="inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-brand-dark" href="/"><ArrowLeft aria-hidden="true" size={16} /> Back to home</Link>
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="relative isolate flex min-h-64 flex-col overflow-hidden rounded-3xl bg-brand p-7 text-white sm:p-9 lg:sticky lg:top-8 lg:min-h-[510px]">
          <div aria-hidden="true" className="absolute -right-16 -top-20 size-60 rounded-full border border-white/10" />
          <div className="relative grid size-12 place-items-center rounded-2xl bg-white/10 text-accent"><Building2 aria-hidden="true" size={23} /></div>
          <div className="relative my-auto py-7">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/70">Choose your Basera profile</p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">For homeowners and property dealers.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/80">Create a public property profile, add homes, and manage renter requests from one place.</p>
          </div>
          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/10 p-4 text-sm text-white/90">
            <p className="flex items-center gap-2"><Check aria-hidden="true" className="text-accent" size={16} /> Choose a homeowner or dealer profile</p>
            <p className="flex items-center gap-2"><Check aria-hidden="true" className="text-accent" size={16} /> Add your CNIC privately to complete setup</p>
          </div>
        </section>
        <DealerOnboardingForm initialFullName={profile?.full_name ?? ""} initialPhone={profile?.phone ?? ""} initialVerification={initialVerification} />
      </div>
    </div>
  </main>;
}
