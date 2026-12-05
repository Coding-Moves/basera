import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Clock3, Mail, Users } from "lucide-react";
import { Footer } from "@/components/site/Footer";
import { Navbar } from "@/components/site/Navbar";
import { formatMonthlyPrice, pricingPlans } from "@/lib/pricing-plans";

export const metadata: Metadata = {
  title: "Plans and pricing | Basera",
  description: "Compare Basera rental listing plans, monthly prices, and agency partnership options.",
};

const planDetails = [
  {
    code: "starter",
    audience: "For owners getting started",
    description: "Try listing your rental homes with no subscription.",
  },
  {
    code: "standard",
    audience: "For growing home lists",
    description: "Room for more homes and a monthly listing boost.",
  },
  {
    code: "pro",
    audience: "For active property dealers",
    description: "More space for a busy rental business.",
  },
  {
    code: "agency",
    audience: "For agencies and partners",
    description: "A larger package for teams managing homes together.",
  },
] as const;

const formatListingCap = (limit: number | null) => limit === null ? "No listing cap" : `Up to ${limit}`;

const comparisonRows = [
  { label: "Monthly price", values: pricingPlans.map((plan) => plan.monthlyPrice === 0 ? "Free" : formatMonthlyPrice(plan.monthlyPrice)) },
  { label: "Active home listings", values: pricingPlans.map((plan) => formatListingCap(plan.listingsLimit)) },
  { label: "Featured boosts per month", values: pricingPlans.map((plan) => plan.boostsLimit === 0 ? "—" : String(plan.boostsLimit)) },
  { label: "Team accounts", values: pricingPlans.map((plan) => plan.seats === 1 ? "1" : `Up to ${plan.seats}`) },
  { label: "Photos per home", values: pricingPlans.map(() => "4–12") },
  { label: "Enquiries and visit requests", values: pricingPlans.map(() => "Included") },
];

const demoLink = "mailto:basera.codingmoves@gmail.com?subject=Basera%20agency%20partnership";

export default function PricingPage() {
  return (
    <main className="min-h-screen overflow-clip bg-page text-ink">
      <Navbar />
      <section aria-labelledby="pricing-heading" className="bg-white/60 pb-12 pt-32 sm:pb-16 sm:pt-36">
        <div className="site-content">
          <p className="eyebrow">Simple plans for every lister</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl lg:text-6xl" id="pricing-heading">
            Start free. Grow when you’re ready.
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            Renters can search, save homes, and arrange visits for free. Owners and property dealers can choose a listing plan as their business grows.
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-accent/50 bg-accent/15 px-4 py-2 text-sm font-semibold text-ink">
            <Clock3 aria-hidden="true" size={16} />
            Plan prices are shown now; payment setup is in progress
          </div>
          <p className="mt-3 text-sm text-muted">No payment is collected yet. Paid plans can’t be activated from this page today.</p>
        </div>
      </section>

      <section aria-label="Basera listing plans" className="section-space pt-8" id="plans">
        <div className="site-content">
          <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-4 xl:gap-4">
            {planDetails.map((details) => {
              const plan = pricingPlans.find((item) => item.code === details.code);
              if (!plan) return null;
              const isAgency = plan.code === "agency";
              const isFree = plan.monthlyPrice === 0;
              const features = [
                `${formatListingCap(plan.listingsLimit)} active home listings`,
                ...(plan.boostsLimit > 0 ? [`${plan.boostsLimit} featured boosts each month`] : []),
                "4–12 photos per home",
                "Enquiries and visit requests",
                plan.seats === 1 ? "One account" : `Up to ${plan.seats} team accounts`,
              ];
              return (
                <article
                  className={`flex min-w-0 flex-col rounded-3xl border p-6 shadow-sm sm:p-7 ${
                    isAgency
                      ? "border-brand bg-brand text-white xl:translate-y-[-8px] xl:shadow-[0_18px_50px_rgba(11,77,62,0.18)]"
                      : plan.code === "pro"
                        ? "border-brand/40 bg-white shadow-[0_18px_50px_rgba(11,77,62,0.10)]"
                        : "border-line bg-white"
                  }`}
                  key={plan.code}
                >
                  <p className={`text-sm font-bold ${isAgency ? "text-[#F3D69E]" : "text-brand"}`}>{details.audience}</p>
                  <h2 className="mt-3 text-2xl font-extrabold tracking-tight">{plan.name}</h2>
                  <p className="mt-4 text-3xl font-extrabold tracking-tight">
                    {isFree ? "Free" : formatMonthlyPrice(plan.monthlyPrice)}
                    {!isFree ? <span className={`ml-1 text-sm font-medium ${isAgency ? "text-white/75" : "text-muted"}`}> / month</span> : null}
                  </p>
                  <p className={`mt-3 min-h-12 text-sm leading-6 ${isAgency ? "text-white/80" : "text-muted"}`}>{details.description}</p>
                  <ul className="mt-5 flex-1 space-y-3">
                    {features.map((feature) => (
                      <li className="flex gap-3 text-sm leading-6" key={feature}>
                        <Check aria-hidden="true" className={`mt-1 shrink-0 ${isAgency ? "text-[#F3D69E]" : "text-brand"}`} size={17} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  {isFree ? (
                    <Link className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-brand/25 px-4 text-sm font-bold text-brand-dark transition hover:bg-brand-light" href="/dealer/onboarding">
                      List a home <ArrowRight aria-hidden="true" size={17} />
                    </Link>
                  ) : (
                    <Link className={`mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition hover:-translate-y-0.5 ${isAgency ? "bg-accent text-ink hover:brightness-95" : "bg-brand text-white hover:bg-brand-dark"}`} href={`/pricing/payment?plan=${plan.code}`}>
                      View payment status <ArrowRight aria-hidden="true" size={17} />
                    </Link>
                  )}
                  {isAgency ? (
                    <a className="mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-bold text-white transition hover:bg-white/10" href={demoLink}>
                      <Mail aria-hidden="true" size={16} /> Discuss a partnership
                    </a>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-labelledby="comparison-heading" className="section-space bg-white/60">
        <div className="site-content">
          <div className="max-w-3xl">
            <p className="eyebrow">Side by side</p>
            <h2 className="section-heading mt-3" id="comparison-heading">Compare plans and prices.</h2>
            <p className="section-copy mt-4">The Agency partnership plan sits at the end of the comparison for teams that need more room. Payment methods are still being prepared.</p>
          </div>
          <div className="mt-8 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="bg-page text-xs font-bold uppercase tracking-wide text-muted">
                  <th className="px-5 py-4">What’s included</th>
                  <th className="px-5 py-4">Starter</th>
                  <th className="px-5 py-4">Standard</th>
                  <th className="px-5 py-4">Pro</th>
                  <th className="px-5 py-4 text-brand-dark">Agency partnership</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row) => (
                  <tr className="border-t border-line" key={row.label}>
                    <th className="px-5 py-4 text-sm font-semibold">{row.label}</th>
                    {row.values.map((value, index) => (
                      <td className={`px-5 py-4 text-sm ${index === 3 ? "font-semibold text-brand-dark" : "text-muted"}`} key={`${row.label}-${index}`}>{value}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-line bg-white p-4 text-sm leading-6 text-muted sm:p-5">
            <Users aria-hidden="true" className="mt-0.5 shrink-0 text-brand" size={19} />
            <p>All plans use the same home photo rules and renter tools. A paid plan is not active until Basera finishes payment setup and confirms the purchase flow.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="pricing-next-step-heading" className="section-space">
        <div className="site-content">
          <div className="rounded-3xl bg-brand px-6 py-10 text-center text-white sm:px-10 sm:py-14">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl" id="pricing-next-step-heading">Want to list a home today?</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">Start on the free Starter plan. For an agency partnership, send us a note and we’ll follow up as the service is prepared.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-ink transition hover:-translate-y-0.5 hover:brightness-95" href="/dealer/onboarding">Start listing free <ArrowRight aria-hidden="true" size={17} /></Link>
              <a className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/35 px-5 text-sm font-bold text-white transition hover:bg-white/10" href={demoLink}><Mail aria-hidden="true" size={17} />Discuss an agency partnership</a>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
