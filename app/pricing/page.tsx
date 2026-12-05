import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Clock3, Mail } from "lucide-react";
import { Footer } from "@/components/site/Footer";
import { Navbar } from "@/components/site/Navbar";

export const metadata: Metadata = {
  title: "Pricing | Basera",
  description: "Compare Basera’s free rental and listing features, and ask about agency partnerships.",
};

const renterFeatures = [
  "Browse rental homes in Multan",
  "Save homes to revisit later",
  "Contact owners and dealers",
  "Request and track viewing visits",
  "No subscription or payment required",
];

const listerFeatures = [
  "Create an owner or dealer profile",
  "Publish up to 10 active rental homes",
  "Add 4–12 photos to each home",
  "Receive and manage enquiries and visit requests",
  "Set times for renters to view your home",
  "Use renter features from the same account",
];

const comparisonRows = [
  { feature: "Browse and save homes", renter: "Included", starter: "Included", agency: "Included" },
  { feature: "Contact owners or request visits", renter: "Included", starter: "Included", agency: "Included" },
  { feature: "Publish rental homes", renter: "—", starter: "Up to 10 active", agency: "Talk with us" },
  { feature: "Photos per home", renter: "—", starter: "4–12 photos", agency: "Talk with us" },
  { feature: "Manage enquiries and visits", renter: "—", starter: "Included", agency: "Partnership details coming soon" },
  { feature: "Team and agency tools", renter: "—", starter: "Not available", agency: "Coming soon" },
  { feature: "Price today", renter: "Free", starter: "Free", agency: "Discuss by email" },
];

const demoLink = "mailto:basera.codingmoves@gmail.com?subject=Basera%20demo%20and%20partnership";

export default function PricingPage() {
  return (
    <main className="min-h-screen overflow-clip bg-page text-ink">
      <Navbar />
      <section aria-labelledby="pricing-heading" className="bg-white/60 pb-14 pt-32 sm:pb-20 sm:pt-36">
        <div className="site-content">
          <p className="eyebrow">Clear, simple plans</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl lg:text-6xl" id="pricing-heading">
            Start free. Find a home or share one.
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            Basera is free for renters, homeowners, and property dealers today. Compare what is included, then choose the path that fits you.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-brand-dark" href="#plans">
              Compare plans <ArrowRight aria-hidden="true" size={17} />
            </Link>
            <Link className="inline-flex min-h-12 items-center rounded-xl border border-line bg-white px-5 text-sm font-bold text-brand-dark transition hover:bg-brand-light" href="/#how-it-works">
              How Basera works
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Basera plans" className="section-space" id="plans">
        <div className="site-content">
          <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_1.15fr_1fr] lg:gap-6">
            <article className="flex flex-col rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
              <p className="eyebrow">For home seekers</p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight">Renters</h2>
              <p className="mt-4 text-4xl font-extrabold tracking-tight">Free</p>
              <p className="mt-2 text-sm leading-6 text-muted">Find a place, save the ones you like, and arrange a visit.</p>
              <ul className="mt-6 flex-1 space-y-3">
                {renterFeatures.map((feature) => <li className="flex gap-3 text-sm leading-6" key={feature}><Check aria-hidden="true" className="mt-1 shrink-0 text-brand" size={17} />{feature}</li>)}
              </ul>
              <Link className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-brand/25 px-4 text-sm font-bold text-brand-dark transition hover:bg-brand-light" href="/search">
                Find a home <ArrowRight aria-hidden="true" size={17} />
              </Link>
            </article>

            <article className="flex flex-col rounded-3xl border-2 border-brand bg-white p-6 shadow-[0_18px_50px_rgba(11,77,62,0.10)] sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="eyebrow">For owners and dealers</p>
                <span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand-dark">Available now</span>
              </div>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight">Starter</h2>
              <p className="mt-4 text-4xl font-extrabold tracking-tight">Free</p>
              <p className="mt-2 text-sm leading-6 text-muted">List rental homes and handle renter requests from your Basera account.</p>
              <ul className="mt-6 flex-1 space-y-3">
                {listerFeatures.map((feature) => <li className="flex gap-3 text-sm leading-6" key={feature}><Check aria-hidden="true" className="mt-1 shrink-0 text-brand" size={17} />{feature}</li>)}
              </ul>
              <Link className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white transition hover:bg-brand-dark" href="/dealer/onboarding">
                List a property <ArrowRight aria-hidden="true" size={17} />
              </Link>
            </article>

            <article className="flex flex-col rounded-3xl border border-[#0B4D3E] bg-[#0B4D3E] p-6 text-white shadow-sm sm:p-8" id="partnerships">
              <div className="flex items-center gap-2 text-sm font-bold text-[#F3D69E]"><Clock3 aria-hidden="true" size={17} />Coming soon</div>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight">Agency & partnerships</h2>
              <p className="mt-4 text-3xl font-extrabold tracking-tight">Let’s talk</p>
              <p className="mt-3 text-sm leading-6 text-white/80">
                We are shaping options for agencies and local property partners. Team features, package details, and pricing are not available yet.
              </p>
              <div className="mt-6 flex-1 rounded-2xl border border-white/20 bg-white/10 p-4">
                <p className="font-bold">Want to work with Basera?</p>
                <p className="mt-2 text-sm leading-6 text-white/80">Tell us what you manage and what would help your business. We can arrange a demo and discuss a partnership.</p>
              </div>
              <a className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#D4A256] px-4 text-sm font-bold text-ink transition hover:-translate-y-0.5 hover:brightness-95" href={demoLink}>
                <Mail aria-hidden="true" size={17} /> Email to book a demo
              </a>
              <p className="mt-3 text-center text-xs text-white/65">Opens an email to Basera; no payment or booking is made.</p>
            </article>
          </div>
        </div>
      </section>

      <section aria-labelledby="comparison-heading" className="section-space bg-white/60">
        <div className="site-content">
          <div className="max-w-3xl">
            <p className="eyebrow">Side by side</p>
            <h2 className="section-heading mt-3" id="comparison-heading">Compare what you get.</h2>
            <p className="section-copy mt-4">The Starter plan is the only active lister plan right now. Agency partnerships are still being planned with local businesses.</p>
          </div>
          <div className="mt-8 grid gap-3 md:gap-0">
            <div className="hidden rounded-t-2xl border border-line bg-page px-5 py-4 text-xs font-bold uppercase tracking-wide text-muted md:grid md:grid-cols-[1.2fr_repeat(3,minmax(0,1fr))] md:gap-4">
              <span>Included</span><span>Renters</span><span>Starter</span><span>Agency & partnerships</span>
            </div>
            {comparisonRows.map((row) => (
              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-line bg-white p-4 md:grid-cols-[1.2fr_repeat(3,minmax(0,1fr))] md:gap-4 md:rounded-none md:border-t-0 md:px-5 md:py-4" key={row.feature}>
                <h3 className="col-span-3 text-sm font-bold md:col-span-1">{row.feature}</h3>
                <div className="min-w-0"><span className="text-[10px] font-bold uppercase tracking-wide text-muted md:hidden">Renters</span><p className="mt-1 text-xs leading-5 text-muted sm:text-sm">{row.renter}</p></div>
                <div className="min-w-0"><span className="text-[10px] font-bold uppercase tracking-wide text-muted md:hidden">Starter</span><p className="mt-1 text-xs leading-5 text-muted sm:text-sm">{row.starter}</p></div>
                <div className="min-w-0"><span className="text-[10px] font-bold uppercase tracking-wide text-muted md:hidden">Agency</span><p className="mt-1 text-xs leading-5 text-muted sm:text-sm">{row.agency}</p></div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm leading-6 text-muted">Paid plans, boosts, agency seats, and online checkout are not available yet. No one is charged through Basera today.</p>
        </div>
      </section>

      <section aria-labelledby="pricing-next-step-heading" className="section-space">
        <div className="site-content">
          <div className="rounded-3xl bg-brand px-6 py-10 text-center text-white sm:px-10 sm:py-14">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl" id="pricing-next-step-heading">Need a plan for your properties?</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">Start with the free Starter plan, or email us to discuss an agency demo or partnership.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-ink transition hover:-translate-y-0.5 hover:brightness-95" href="/dealer/onboarding">Start listing free <ArrowRight aria-hidden="true" size={17} /></Link>
              <a className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/35 px-5 text-sm font-bold text-white transition hover:bg-white/10" href={demoLink}><Mail aria-hidden="true" size={17} />Discuss a partnership</a>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
