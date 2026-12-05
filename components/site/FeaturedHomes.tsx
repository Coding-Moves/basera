import Link from "next/link";
import Image from "next/image";
import { Bath, BedDouble, MapPin } from "lucide-react";
import { demoHomes, landingAreas } from "@/lib/landing-data";
import { ScrollReveal } from "@/components/scroll-reveal";
import { FeaturedHomeCarouselControls } from "@/components/site/FeaturedHomeCarouselControls";

export function FeaturedHomes() {
  return <section aria-labelledby="featured-heading" className="section-space" id="featured-homes">
    <div className="site-content">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <ScrollReveal className="max-w-2xl" direction="left">
          <p className="eyebrow">A preview of Basera</p>
          <h2 className="section-heading mt-3" id="featured-heading">See the details that help you decide.</h2>
          <p className="section-copy mt-4 text-sm">Sample cards only; they show rental details and are not available listings.</p>
        </ScrollReveal>
        <div className="flex items-center gap-3">
          <Link className="inline-flex min-h-11 items-center text-sm font-bold text-brand transition hover:text-brand-dark" href="/search">See all homes <span aria-hidden="true">→</span></Link>
          <FeaturedHomeCarouselControls />
        </div>
      </div>
      <div aria-label="Sample home listings" className="demo-home-rail mt-9" id="featured-home-rail">
        {demoHomes.map((home) => {
          const area = landingAreas.find((entry) => entry.name === home.area) ?? landingAreas[0];
          return <article className="demo-home-card" key={home.id}>
            <div className="demo-home-art">
              <Image alt={area.photoAlt} className="object-cover" fill sizes="(min-width: 1024px) 33vw, 82vw" src={area.photo} />
            </div>
            <div className="p-5 sm:p-6">
              <div><p className="text-xs font-bold uppercase tracking-[.12em] text-brand">{home.kind} · for rent</p><h3 className="mt-2 text-lg font-bold leading-snug text-ink">{home.title}</h3></div>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-muted"><MapPin aria-hidden="true" size={15} />{home.area}, Multan</p>
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4"><span className="text-lg font-extrabold text-ink">Rs {home.rent.toLocaleString()}<span className="ml-1 text-xs font-medium text-muted">/ month</span></span><span className="flex items-center gap-3 text-xs font-semibold text-muted"><span className="inline-flex items-center gap-1"><BedDouble aria-hidden="true" size={15} />{home.beds}</span><span className="inline-flex items-center gap-1"><Bath aria-hidden="true" size={15} />{home.baths}</span></span></div>
            </div>
          </article>;
        })}
      </div>
    </div>
  </section>;
}
