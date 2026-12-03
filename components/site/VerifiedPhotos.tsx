import { Camera, ClipboardCheck, Eye, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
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
          <li className="flex items-start gap-3"><span className="feature-icon"><ClipboardCheck aria-hidden="true" size={18} /></span><span>Owner, dealer, and agency profiles are reviewed before listings can go public.</span></li>
          <li className="flex items-start gap-3"><span className="feature-icon"><Eye aria-hidden="true" size={18} /></span><span>Request a visit when you want to see a home in person.</span></li>
        </ul>
      </ScrollReveal>
      <ScrollReveal className="mx-auto w-full max-w-[510px]" direction="right">
        <div className="photo-feature-card">
          <div className="photo-feature-top"><span className="flex size-10 items-center justify-center rounded-xl bg-brand-light text-brand"><ImageIcon aria-hidden="true" size={20} /></span><div><p className="text-sm font-bold text-ink">Example photo gallery</p><p className="text-xs text-muted">Sample home imagery</p></div></div>
          <div className="photo-feature-grid">
            <div className="photo-feature-art photo-feature-art-main"><Image alt="Sample living room in a South Asian home" className="object-cover" fill sizes="(min-width: 1024px) 250px, 55vw" src="/images/landing/sample-south-asian-living-room.webp" unoptimized /><span className="photo-label">Sample photo</span></div>
            <div className="photo-feature-art"><Image alt="Sample bedroom interior" className="object-cover" fill sizes="(min-width: 1024px) 200px, 35vw" src="/images/landing/sample-bedroom.webp" unoptimized /></div>
            <div className="photo-feature-art"><Image alt="Sample apartment kitchen and dining area" className="object-cover" fill sizes="(min-width: 1024px) 200px, 35vw" src="/images/landing/sample-kitchen.webp" unoptimized /></div>
          </div>
          <div className="mt-4 rounded-xl bg-page px-4 py-3 text-xs leading-5 text-muted">Sample photos only; these are not Basera listings and their locations have not been verified.</div>
        </div>
      </ScrollReveal>
    </div>
  </section>;
}
