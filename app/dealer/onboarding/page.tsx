import Link from "next/link";
import { ArrowLeft, Building2, Check, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { DealerOnboardingForm } from "@/components/dealer-onboarding-form";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function DealerOnboardingPage() {
  const user = await requireUser("/dealer/onboarding");
  const supabase = await createClient();
  const [{ data: dealer }, { data: verification }, { data: profile }] = await Promise.all([
    supabase.from("dealers").select("profile_id, business_name, kind, status, about").eq("profile_id", user.id).maybeSingle(),
    supabase.from("lister_verification_documents").select("storage_path").eq("dealer_id", user.id).maybeSingle(),
    supabase.from("profiles").select("phone").eq("id", user.id).maybeSingle(),
  ]);
  const verificationFile = verification?.storage_path
    ? await supabase.storage.from("verification-docs").createSignedUrl(verification.storage_path, 60)
    : null;
  const hasVerificationFile = Boolean(verificationFile?.data?.signedUrl && !verificationFile.error);
  const needsVerification = Boolean(dealer && dealer.status === "pending" && !hasVerificationFile);
  if (dealer && !needsVerification) redirect("/dealer");

  return <main className="min-h-screen text-ink">
    <SiteHeader />
    <div className="site-shell py-7 sm:py-10">
      <Link className="inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-brand-dark" href="/"><ArrowLeft aria-hidden="true" size={16} /> Back to home</Link>
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="relative isolate flex min-h-64 flex-col overflow-hidden rounded-3xl bg-brand p-7 text-white sm:p-9 lg:sticky lg:top-8 lg:min-h-[510px]">
          <div aria-hidden="true" className="absolute -right-16 -top-20 size-60 rounded-full border border-white/10" />
          <div className="relative grid size-12 place-items-center rounded-2xl bg-white/10 text-accent"><Building2 aria-hidden="true" size={23} /></div>
          <div className="relative my-auto py-7">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/70">Lister profile setup</p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Introduce yourself to renters.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/80">A clear profile helps people feel confident before they request a viewing.</p>
          </div>
          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/10 p-4 text-sm text-white/90">
            <p className="flex items-center gap-2"><Check aria-hidden="true" className="text-accent" size={16} /> Add and manage your rental homes</p>
            <p className="flex items-center gap-2"><ShieldCheck aria-hidden="true" className="text-accent" size={16} /> Your listings stay private until review</p>
          </div>
        </section>
        <DealerOnboardingForm
          initialAbout={dealer?.about ?? ""}
          initialBusinessName={dealer?.business_name ?? ""}
          initialKind={dealer?.kind ?? "owner"}
          initialPhone={profile?.phone ?? ""}
          needsVerification={needsVerification}
        />
      </div>
    </div>
  </main>;
}
