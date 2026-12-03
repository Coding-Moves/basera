import { BadgeCheck, Camera, ClipboardCheck, Eye, Image as ImageIcon } from "lucide-react";
import { ScrollReveal } from "@/components/scroll-reveal";

export function VerifiedPhotos() {
  return <section aria-labelledby="photos-heading" className="photo-feature-section section-space text-white">
    <div aria-hidden="true" className="photo-feature-glow" />
    <div className="site-content relative grid items-center gap-10 lg:grid-cols-[1fr_0.9fr] lg:gap-20">
      <ScrollReveal className="max-w-xl" direction="left">
        <p className="eyebrow text-[#F3D69E]">The Basera difference</p>
        <h2 className="section-heading mt-3 text-white" id="photos-heading">Clear photos. Useful details. Better decisions.</h2>
        <p className="mt-5 text-base leading-7 text-white/80">Compare the home’s photos, rent, features and neighborhood before you contact the owner or request a visit.</p>
        <div className="mt-7 h-1 w-16 rounded-full bg-accent" />
        <ul className="mt-7 space-y-4 text-sm leading-6 text-white/90">
          <li className="flex items-start gap-3"><span className="feature-icon"><Camera aria-hidden="true" size={18} /></span><span>Each listing can include 4–12 photos uploaded by its lister.</span></li>
          <li className="flex items-start gap-3"><span className="feature-icon"><ClipboardCheck aria-hidden="true" size={18} /></span><span>Owner and dealer profiles are reviewed before listings can go public.</span></li>
          <li className="flex items-start gap-3"><span className="feature-icon"><Eye aria-hidden="true" size={18} /></span><span>Request a visit when you want to see a home in person.</span></li>
        </ul>
      </ScrollReveal>
      <ScrollReveal className="mx-auto w-full max-w-[510px]" direction="right">
        <div className="photo-feature-card">
          <div className="photo-feature-top"><span className="flex size-10 items-center justify-center rounded-xl bg-brand-light text-brand"><ImageIcon aria-hidden="true" size={20} /></span><div><p className="text-sm font-bold text-ink">Listing photos</p><p className="text-xs text-muted">Added by the owner or dealer</p></div><BadgeCheck aria-hidden="true" className="ml-auto text-brand" size={21} /></div>
          <div className="photo-feature-grid"><div className="photo-feature-art photo-feature-art-main"><span aria-hidden="true" className="feature-house" /><span className="photo-label">Sample photo area</span></div><div className="photo-feature-art photo-feature-art-side"><span aria-hidden="true" className="feature-window" /></div><div className="photo-feature-art photo-feature-art-side photo-feature-art-third"><span aria-hidden="true" className="feature-window" /></div></div>
          <div className="mt-4 rounded-xl bg-page px-4 py-3 text-xs leading-5 text-muted">Illustrative preview. Basera checks owner and dealer profiles; it does not currently verify where a photo was taken.</div>
        </div>
      </ScrollReveal>
    </div>
  </section>;
}
