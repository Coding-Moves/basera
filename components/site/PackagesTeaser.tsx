import Link from "next/link";
import { ArrowRight, Check, Clock3 } from "lucide-react";
import { ScrollReveal } from "@/components/scroll-reveal";
import { formatMonthlyPrice, pricingPlans } from "@/lib/pricing-plans";

function formatListingCap(limit: number | null) {
  return limit === null ? "No listing cap" : `Up to ${limit} active homes`;
}

export function PackagesTeaser() {
  return <section aria-labelledby="packages-heading" className="section-space bg-white/60" id="packages">
    <div className="site-content">
      <div className="mx-auto max-w-2xl text-center">
        <ScrollReveal>
          <p className="eyebrow">Plans for renters and listers</p>
          <h2 className="section-heading mt-3" id="packages-heading">Start free. Choose a plan as you grow.</h2>
          <p className="section-copy mt-4">Renters can search and contact listers for free. Owners and property dealers can start with Starter, then choose more listing capacity as their business grows.</p>
        </ScrollReveal>
      </div>
      <div className="mt-9 grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {pricingPlans.map((plan, index) => {
          const isAgency = plan.code === "agency";
          const isPro = plan.code === "pro";
          const isFree = plan.monthlyPrice === 0;
          const features = [
            formatListingCap(plan.listingsLimit),
            ...(plan.boostsLimit > 0 ? [`${plan.boostsLimit} featured ${plan.boostsLimit === 1 ? "boost" : "boosts"} each month`] : []),
            "4–12 photos per home",
            plan.seats === 1 ? "One account" : `Up to ${plan.seats} team accounts`,
          ];

          return (
            <ScrollReveal className="h-full" delay={index * 60} key={plan.code}>
              <article className={`flex h-full flex-col rounded-3xl border p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg sm:p-6 ${
                isAgency
                  ? "border-brand bg-brand text-white"
                  : isPro
                    ? "border-brand/40 bg-white shadow-[0_14px_36px_rgba(11,77,62,0.10)]"
                    : "border-line bg-white"
              }`}>
                <p className={`text-sm font-bold ${isAgency ? "text-[#F3D69E]" : "text-brand"}`}>{plan.audience}</p>
                <h3 className="mt-2 text-xl font-extrabold tracking-tight">{plan.name}</h3>
                <p className="mt-3 text-3xl font-extrabold tracking-tight">
                  {isFree ? "Free" : formatMonthlyPrice(plan.monthlyPrice)}
                  {!isFree ? <span className={`ml-1 text-sm font-medium ${isAgency ? "text-white/75" : "text-muted"}`}> / month</span> : null}
                </p>
                <p className={`mt-2 min-h-12 text-sm leading-6 ${isAgency ? "text-white/80" : "text-muted"}`}>{plan.description}</p>
                <ul className="mt-4 flex-1 space-y-2.5">
                  {features.map((feature) => (
                    <li className="flex gap-2.5 text-sm leading-5" key={feature}>
                      <Check aria-hidden="true" className={`mt-0.5 shrink-0 ${isAgency ? "text-[#F3D69E]" : "text-brand"}`} size={16} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  className={`mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition hover:gap-3 ${
                    isFree
                      ? "border border-brand/25 text-brand-dark hover:bg-brand-light"
                      : isAgency
                        ? "bg-accent text-ink hover:brightness-95"
                        : "bg-brand text-white hover:bg-brand-dark"
                  }`}
                  href={isFree ? "/dealer/onboarding" : `/pricing/payment?plan=${plan.code}`}
                >
                  {isFree ? "List a home" : "View payment status"} <ArrowRight aria-hidden="true" size={16} />
                </Link>
              </article>
            </ScrollReveal>
          );
        })}
      </div>
      <p className="mx-auto mt-5 flex max-w-3xl items-start justify-center gap-2 text-center text-xs leading-5 text-muted">
        <Clock3 aria-hidden="true" className="mt-0.5 shrink-0" size={14} />
        Paid plan prices are shown for planning. Payment setup is in progress, so paid plans cannot be activated or charged yet.
      </p>
      <div className="mt-5 text-center"><Link className="text-sm font-bold text-brand hover:underline" href="/pricing">Compare all plan details</Link></div>
    </div>
  </section>;
}
