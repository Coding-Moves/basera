import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ScrollReveal } from "@/components/scroll-reveal";

export function FinalCta() {
  return <section aria-labelledby="final-cta-heading" className="section-space">
    <div className="site-content">
      <ScrollReveal className="final-cta-band">
        <p className="eyebrow text-[#F3D69E]">Your next move starts here</p>
        <h2 className="mt-3 text-3xl font-bold tracking-[-.03em] text-white sm:text-4xl lg:text-5xl" id="final-cta-heading">Find your next home in Multan.</h2>
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-white/80">Search rentals by neighborhood, rooms and budget—or share a home with local renters.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3"><Link className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-ink transition hover:-translate-y-0.5 hover:brightness-95" href="/search">Find a home <ArrowRight aria-hidden="true" size={17} /></Link><Link className="inline-flex min-h-12 items-center rounded-xl border border-white/30 px-5 text-sm font-bold text-white transition hover:bg-white/10" href="/dealer/onboarding">List my property</Link></div>
      </ScrollReveal>
    </div>
  </section>;
}
