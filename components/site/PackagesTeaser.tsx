import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { packagePlans } from "@/lib/landing-data";
import { ScrollReveal } from "@/components/scroll-reveal";

export function PackagesTeaser() {
  return <section aria-labelledby="packages-heading" className="section-space bg-white/60" id="packages">
    <div className="site-content">
      <div className="mx-auto max-w-2xl text-center">
        <ScrollReveal>
          <p className="eyebrow">Free to get started</p>
          <h2 className="section-heading mt-3" id="packages-heading">Find a home or list one, free.</h2>
          <p className="section-copy mt-4">Renters can browse and contact listers for free. Owners and property dealers can publish up to ten active homes.</p>
        </ScrollReveal>
      </div>
      <div className="mx-auto mt-9 grid max-w-md gap-4">
        {packagePlans.map((plan, index) => {
          return <ScrollReveal className="h-full" delay={index * 60} key={plan.name}>
          <article className="package-card h-full">
            <p className="text-sm font-bold text-brand">{plan.name}</p>
            <p className="mt-3 text-3xl font-extrabold tracking-tight text-ink">{plan.price}</p>
            <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-muted"><Check aria-hidden="true" className="mt-1 shrink-0 text-brand" size={16} />{plan.detail}</p>
            <Link className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand transition hover:gap-3" href="/dealer/onboarding">List a home <ArrowRight aria-hidden="true" size={16} /></Link>
          </article>
        </ScrollReveal>;
        })}
      </div>
      <p className="mx-auto mt-4 max-w-2xl text-center text-xs leading-5 text-muted">Paid plans and online payments are not available yet. We’ll add them after Basera has an affordable merchant payment connection.</p>
      <div className="mt-5 text-center"><Link className="text-sm font-bold text-brand hover:underline" href="/#how-it-works">See how Basera works</Link></div>
    </div>
  </section>;
}
