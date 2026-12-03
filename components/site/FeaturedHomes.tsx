"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Bath, BedDouble, MapPin } from "lucide-react";
import { useRef } from "react";
import { demoHomes, landingAreas } from "@/lib/landing-data";
import { ScrollReveal } from "@/components/scroll-reveal";

export function FeaturedHomes() {
  const rail = useRef<HTMLDivElement>(null);

  function moveRail(direction: -1 | 1) {
    const element = rail.current;
    if (!element) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    element.scrollBy({ left: direction * Math.min(element.clientWidth * 0.82, 640), behavior });
  }

  return <section aria-labelledby="featured-heading" className="section-space" id="featured-homes">
    <div className="site-content">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <ScrollReveal className="max-w-2xl" direction="left">
          <p className="eyebrow">A preview of Basera</p>
          <h2 className="section-heading mt-3" id="featured-heading">See the details that help you decide.</h2>
          <p className="section-copy mt-4">These sample cards show how a listing can present rent, rooms and neighborhood.</p>
        </ScrollReveal>
        <div className="flex items-center gap-3">
          <Link className="text-sm font-bold text-brand transition hover:text-brand-dark" href="/search">See all homes <span aria-hidden="true">→</span></Link>
          <button aria-label="Scroll to previous sample home" className="carousel-arrow" onClick={() => moveRail(-1)} type="button"><ArrowLeft aria-hidden="true" size={18} /></button>
          <button aria-label="Scroll to next sample home" className="carousel-arrow" onClick={() => moveRail(1)} type="button"><ArrowRight aria-hidden="true" size={18} /></button>
        </div>
      </div>
      <div aria-label="Sample home listings" className="demo-home-rail mt-9" ref={rail}>
        {demoHomes.map((home, index) => {
          const area = landingAreas.find((entry) => entry.name === home.area) ?? landingAreas[0];
          return <article className="demo-home-card" key={home.id}>
            <div className="demo-home-art" style={{ backgroundImage: `linear-gradient(150deg, rgba(11,77,62,.08), rgba(11,77,62,.28)), url(${area.photo})` }}>
              <span className="demo-badge">Sample preview</span>
              <span aria-hidden="true" className={`demo-home-sun demo-home-sun-${index + 1}`} />
              <span aria-hidden="true" className="demo-home-shape" />
            </div>
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.12em] text-brand">{home.kind} · for rent</p><h3 className="mt-2 text-lg font-bold leading-snug text-ink">{home.title}</h3></div><span className="shrink-0 rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand-dark">Demo</span></div>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-muted"><MapPin aria-hidden="true" size={15} />{home.area}, Multan</p>
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4"><span className="text-lg font-extrabold text-ink">Rs {home.rent.toLocaleString()}<span className="ml-1 text-xs font-medium text-muted">/ month</span></span><span className="flex items-center gap-3 text-xs font-semibold text-muted"><span className="inline-flex items-center gap-1"><BedDouble aria-hidden="true" size={15} />{home.beds}</span><span className="inline-flex items-center gap-1"><Bath aria-hidden="true" size={15} />{home.baths}</span></span></div>
            </div>
          </article>;
        })}
      </div>
      <p className="mt-4 text-xs leading-5 text-muted">Sample content only. These cards are not available rental listings.</p>
    </div>
  </section>;
}
