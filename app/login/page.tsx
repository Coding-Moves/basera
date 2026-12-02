import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, MapPin, ShieldCheck } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const configured = Boolean(getSupabasePublicConfig());

  return <main className="min-h-screen bg-page text-ink">
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative isolate overflow-hidden bg-brand-light px-6 py-7 sm:px-10 lg:px-14 lg:py-10">
        <div aria-hidden="true" className="absolute -right-24 -top-28 size-80 rounded-full border border-brand/10" />
        <div aria-hidden="true" className="absolute -right-7 -top-12 size-56 rounded-full border border-accent/20" />
        <div className="relative mx-auto flex min-h-[390px] max-w-2xl flex-col lg:min-h-[calc(100vh-80px)]">
          <Link aria-label="Basera home" className="inline-flex w-fit" href="/">
            <Image alt="Basera" height={44} priority src="/brand/basera-logo-horizontal.svg" width={204} />
          </Link>
          <div className="mt-10 max-w-xl lg:my-auto lg:py-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand/10 bg-white/70 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-brand-dark">
              <MapPin aria-hidden="true" size={14} /> Made for Multan
            </p>
            <h2 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">Find a place<br className="hidden sm:block" /> to feel at home.</h2>
            <p className="mt-4 max-w-lg text-base leading-7 text-muted">Browse local rentals, save the homes you like, and arrange a visit with the owner.</p>
            <div className="mt-7 flex items-center gap-3 text-sm font-semibold text-brand-dark">
              <span className="grid size-10 place-items-center rounded-xl bg-white text-brand"><ShieldCheck aria-hidden="true" size={20} /></span>
              Clear details. A more personal way to find home.
            </div>
          </div>
          <div className="auth-home-scene mt-9" aria-hidden="true">
            <svg className="h-full w-full" viewBox="0 0 720 300" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="720" height="300" rx="24" fill="#E7F0F0" />
              <circle cx="585" cy="76" r="34" fill="#D8895C" fillOpacity=".84" />
              <path d="M0 224C113 193 180 231 279 205C369 181 438 205 526 172C615 139 665 160 720 132V300H0V224Z" fill="#BCD6D4" />
              <path d="M91 226V147L174 83L257 147V226H91Z" fill="#163C4B" />
              <path d="M75 151L174 73L273 151" stroke="#163C4B" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="119" y="160" width="40" height="43" rx="5" fill="#F4F7F7" />
              <rect x="188" y="160" width="40" height="43" rx="5" fill="#F4F7F7" />
              <rect x="161" y="184" width="28" height="42" rx="5" fill="#D8895C" />
              <path d="M329 223V173L387 127L445 173V223H329Z" fill="#1D5C6A" />
              <path d="M317 176L387 119L457 176" stroke="#1D5C6A" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="348" y="179" width="28" height="30" rx="4" fill="#F4F7F7" />
              <rect x="397" y="179" width="28" height="30" rx="4" fill="#F4F7F7" />
              <path d="M516 224V183L566 143L616 183V224H516Z" fill="#D8895C" />
              <path d="M505 185L566 136L627 185" stroke="#D8895C" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="537" y="188" width="23" height="25" rx="3" fill="#F4F7F7" />
              <rect x="575" y="188" width="23" height="25" rx="3" fill="#F4F7F7" />
              <path d="M0 261C137 239 227 269 365 245C515 219 624 249 720 220V300H0V261Z" fill="#9FBFBA" />
            </svg>
          </div>
        </div>
      </aside>

      <section className="flex min-w-0 items-center justify-center px-5 py-9 sm:px-10 lg:px-14">
        <div className="w-full max-w-[460px]">
          <Link className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-brand-dark" href="/">
            <ArrowLeft aria-hidden="true" size={16} /> Back to home
          </Link>
          <div className="rounded-3xl border border-line bg-white px-6 py-8 shadow-[0_24px_70px_rgba(23,43,53,0.08)] sm:px-9 sm:py-10">
            {configured
              ? <AuthForm confirmationError={error === "confirmation"} nextPath={safeNextPath(next)} />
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
