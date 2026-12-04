import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const configured = Boolean(getSupabasePublicConfig());
  const nextPath = next ? safeNextPath(next) : undefined;

  return <main className="min-h-screen bg-page text-ink">
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative isolate min-h-[330px] overflow-hidden bg-brand-dark text-white sm:min-h-[400px] lg:min-h-screen">
        <Image alt="A bright, welcoming South Asian living room" className="absolute inset-0 size-full object-cover" fill priority sizes="(max-width: 1024px) 100vw, 50vw" src="/images/landing/sample-south-asian-living-room.webp" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#102f2a]/95 via-[#102f2a]/45 to-[#102f2a]/15 lg:bg-gradient-to-r lg:from-[#102f2a]/80 lg:via-[#102f2a]/35 lg:to-transparent" />
        <div className="relative mx-auto flex min-h-[330px] max-w-2xl flex-col px-5 py-6 sm:min-h-[400px] sm:px-10 sm:py-8 lg:min-h-screen lg:px-14 lg:py-10">
          <Link aria-label="Basera home" className="inline-flex w-fit rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white" href="/">
            <Image alt="Basera" height={44} priority src="/brand/basera-logo-horizontal-cream.svg" width={204} />
          </Link>
          <div className="mt-auto max-w-xl pb-2 pt-12 sm:pb-8 lg:pb-14">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-white backdrop-blur-sm">
              <MapPin aria-hidden="true" size={14} /> Made for Multan
            </p>
            <h2 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">Find a place<br className="hidden sm:block" /> to feel at home.</h2>
            <p className="mt-4 max-w-lg text-base leading-7 text-white/85">Browse local rentals, save homes you like, and arrange a visit with the owner.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 py-2 text-sm font-bold text-brand-dark transition hover:-translate-y-0.5 hover:bg-brand-light" href="/search">Find a home</Link>
              <Link className="inline-flex min-h-11 items-center rounded-xl border border-white/50 bg-white/10 px-4 py-2 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20" href="/dealer/onboarding">List a property</Link>
            </div>
          </div>
        </div>
      </aside>

      <section className="flex min-w-0 items-center justify-center px-5 py-8 sm:px-10 sm:py-10 lg:px-14">
        <div className="w-full max-w-[460px]">
          <Link className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted transition hover:text-brand-dark" href="/search">
            <ArrowLeft aria-hidden="true" size={16} /> Browse homes
          </Link>
          <div className="rounded-3xl border border-line bg-white px-6 py-8 shadow-[0_24px_70px_rgba(23,43,53,0.08)] sm:px-9 sm:py-10">
            {configured
              ? <AuthForm confirmationError={error === "confirmation"} nextPath={nextPath} />
              : <section aria-labelledby="auth-config-title">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Your Basera account</p>
                <h1 className="mt-3 text-3xl font-extrabold tracking-tight" id="auth-config-title">Sign-in is being connected</h1>
                <p className="mt-3 text-sm leading-6 text-muted">This deployment still needs the Supabase project URL and public key.</p>
              </section>}
          </div>
          <p className="mt-5 text-center text-xs leading-5 text-muted">Your account keeps saved homes and viewing requests together.</p>
        </div>
      </section>
    </div>
  </main>;
}
