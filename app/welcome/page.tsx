import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Check, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ResendConfirmationButton } from "@/components/resend-confirmation-button";
import { createClient } from "@/lib/supabase/server";
import { getProfile, requireUser } from "@/lib/auth";
import { RoleChooser } from "@/components/role-chooser";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const user = await requireUser("/welcome");
  const profile = await getProfile(user.id);
  if (profile?.role === "tenant") redirect("/");
  if (profile?.role === "dealer") redirect("/dealer/onboarding");
  if (profile?.role === "admin") redirect("/admin");
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  const confirmed = Boolean(authData.user?.email_confirmed_at);

  return <main className="min-h-screen text-ink">
    <SiteHeader />
    <div className="site-shell flex min-h-[calc(100vh-88px)] items-center py-8 sm:py-12">
      <div className="mx-auto grid w-full max-w-5xl gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="relative isolate flex min-h-72 flex-col overflow-hidden rounded-3xl bg-brand p-7 text-white sm:p-9 lg:min-h-[500px]">
          <div aria-hidden="true" className="absolute -right-16 -top-20 size-60 rounded-full border border-white/10" />
          <div aria-hidden="true" className="absolute -right-4 -top-8 size-44 rounded-full border border-accent/40" />
          <p className="relative text-xs font-bold uppercase tracking-[0.15em] text-white/75">Your Basera account</p>
          <div className="relative my-auto py-8">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold"><Check aria-hidden="true" size={14} /> You’re signed in</p>
            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">A better home search starts here.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/80">Choose how you want to use Basera. You can browse homes or prepare a property listing.</p>
          </div>
          <div className="relative flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-accent"><MapPin aria-hidden="true" size={19} /></span>
            <span><span className="block text-sm font-bold">Local homes, clearer choices</span><span className="mt-0.5 block text-xs text-white/70">Built for renters and owners in Multan</span></span>
          </div>
        </section>

        <section className="self-center rounded-3xl border border-line bg-white p-6 shadow-[0_20px_60px_rgba(23,43,53,0.07)] sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Choose your path</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">How will you use Basera?</h2>
          <p className="mt-3 max-w-lg text-sm leading-6 text-muted">Pick the option that fits. You can browse public homes without choosing an account type.</p>
          {confirmed
            ? <RoleChooser />
            : <div className="mt-6 rounded-2xl border border-accent/30 bg-[#FBF5F0] p-5">
              <h3 className="font-bold">Confirm your email first</h3>
              <p className="mt-2 text-sm leading-6 text-muted">Open the confirmation link we sent, then come back to choose your account type.</p>
              <ResendConfirmationButton />
              <Link className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-dark underline underline-offset-4" href="/login">Back to sign in <ArrowRight aria-hidden="true" size={16} /></Link>
            </div>}
        </section>
      </div>
    </div>
  </main>;
}
