import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { packagePlans } from "@/lib/packages";
import { ScrollReveal } from "@/components/scroll-reveal";

export function PackagesTeaser() {
  return <section aria-labelledby="packages-heading" className="section-space bg-white/60" id="packages">
    <div className="site-content">
      <div className="mx-auto max-w-2xl text-center">
        <ScrollReveal>
          <p className="eyebrow">For homeowners</p>
          <h2 className="section-heading mt-3" id="packages-heading">A plan for every portfolio.</h2>
          <p className="section-copy mt-4">Review the current Basera package options before you decide how to list.</p>
        </ScrollReveal>
      </div>
      <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {packagePlans.map((plan, index) => {
          const featured = plan.name === "Pro";
          return <ScrollReveal className="h-full" delay={index * 60} key={plan.name}>
          <article className={`package-card h-full ${featured ? "package-card-featured" : ""}`}>
            {featured ? <span className="package-ribbon">Most popular</span> : null}
            <p className="text-sm font-bold text-brand">{plan.name}</p>
            <p className="mt-3 text-3xl font-extrabold tracking-tight text-ink">{plan.price}</p>
            <div className="mt-3 space-y-1 text-sm leading-6 text-muted">
              {[plan.listings, plan.boosts, plan.seats].map((detail) => <p className="flex items-start gap-2" key={detail}><Check aria-hidden="true" className="mt-1 shrink-0 text-brand" size={16} />{detail}</p>)}
            </div>
            <Link className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand transition hover:gap-3" href="/dealer/onboarding">Get started <ArrowRight aria-hidden="true" size={16} /></Link>
          </article>
        </ScrollReveal>;
        })}
      </div>
      <p className="mt-4 text-center text-xs leading-5 text-muted">These are the current proposed prices and limits. They are not a live purchase offer, and online checkout is not available yet.</p>
      <div className="mt-5 text-center"><Link className="inline-flex min-h-11 items-center text-sm font-bold text-brand hover:underline" href="/docs">Compare package details</Link></div>
    </div>
  </section>;
}
