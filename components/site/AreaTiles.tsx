import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { landingAreas } from "@/lib/landing-data";
import { ScrollReveal } from "@/components/scroll-reveal";

export function AreaTiles() {
  return <section aria-labelledby="areas-heading" className="section-space bg-white/60">
    <div className="site-content">
      <ScrollReveal className="max-w-2xl" direction="right">
        <p className="eyebrow">Explore Multan</p>
        <h2 className="section-heading mt-3" id="areas-heading">Start with a neighborhood you know.</h2>
        <p className="section-copy mt-4">Choose an area to narrow the rental search. More local area photography can replace these illustrations later.</p>
      </ScrollReveal>
      <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {landingAreas.map((area, index) => <ScrollReveal className="h-full" delay={(index % 4) * 55} direction={index % 2 ? "right" : "left"} key={area.slug}>
          <Link className="area-tile group" href={`/search?area=${area.slug}`}>
            <Image alt={`${area.name} illustration placeholder`} className="area-tile-image" height={640} loading="lazy" src={area.photo} width={800} />
            <span aria-hidden="true" className="area-tile-overlay" />
            <span className="area-placeholder-label">Illustration</span>
            <span className="area-tile-content"><span className="flex items-center gap-2 text-xs font-semibold text-white/85"><MapPin aria-hidden="true" size={14} />Multan</span><span className="mt-1 flex items-center justify-between gap-2 text-xl font-bold text-white">{area.name}<ArrowUpRight aria-hidden="true" className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" size={20} /></span><span className="mt-2 text-sm font-semibold text-white/85">View homes</span></span>
          </Link>
        </ScrollReveal>)}
      </div>
    </div>
  </section>;
}
