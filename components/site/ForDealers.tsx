import Link from "next/link";
import { ArrowRight, ClipboardList, FileImage, MessageCircle, Plus, ShieldCheck } from "lucide-react";
import { ScrollReveal } from "@/components/scroll-reveal";

const benefits = [
  { title: "Prepare a listing", body: "Add rent, neighborhood, rooms and photos in one form.", icon: FileImage },
  { title: "Keep track of drafts", body: "Save your work privately while the profile review is pending.", icon: ClipboardList },
  { title: "Handle renter requests", body: "Review enquiries and visit requests from your dashboard.", icon: MessageCircle },
];

export function ForDealers() {
  return <section aria-labelledby="dealers-heading" className="section-space">
    <div className="site-content grid items-center gap-11 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
      <ScrollReveal className="max-w-xl" direction="left">
        <p className="eyebrow">For owners, dealers and agencies</p>
        <h2 className="section-heading mt-3" id="dealers-heading">Your listings, working harder.</h2>
        <p className="section-copy mt-4">Bring the details renters ask about into one clear place. Draft listings stay private until your profile is approved.</p>
        <ul className="mt-7 space-y-5">{benefits.map(({ title, body, icon: Icon }) => <li className="flex gap-3" key={title}><span className="feature-icon feature-icon-light"><Icon aria-hidden="true" size={18} /></span><span><span className="block text-sm font-bold text-ink">{title}</span><span className="mt-1 block text-sm leading-6 text-muted">{body}</span></span></li>)}</ul>
        <div className="mt-8 flex flex-wrap gap-3"><Link className="button-primary" href="/dealer/onboarding">List your property <ArrowRight aria-hidden="true" size={17} /></Link><Link className="button-secondary" href="#packages">See packages</Link></div>
      </ScrollReveal>
      <ScrollReveal direction="right">
        <div aria-label="Illustration of the owner dashboard" className="dealer-dashboard">
          <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-7"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-brand">Basera dashboard</p><h3 className="mt-1 text-lg font-bold text-ink">Your homes</h3></div><span className="grid size-10 place-items-center rounded-xl bg-brand-light text-brand"><ShieldCheck aria-hidden="true" size={19} /></span></div>
          <div className="grid gap-4 p-5 sm:p-7">
            <div className="dashboard-summary"><span className="text-sm font-semibold text-muted">Listing progress</span><span className="text-xs font-bold text-brand">Complete at your pace</span><div aria-hidden="true" className="dashboard-progress"><span /></div></div>
            <div className="dashboard-listing"><span className="dashboard-listing-art" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-ink">Your property details</span><span className="mt-1 block text-xs text-muted">Photos · rent · neighborhood</span></span><span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">Draft</span></div>
            <div className="dashboard-listing"><span className="grid size-11 place-items-center rounded-xl bg-brand-light text-brand"><ClipboardList aria-hidden="true" size={18} /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-ink">Profile review</span><span className="mt-1 block text-xs text-muted">Required before publishing</span></span><span className="rounded-full bg-brand-light px-2.5 py-1 text-[11px] font-bold text-brand-dark">In review</span></div>
            <div className="dashboard-add"><Plus aria-hidden="true" size={17} />Add a property</div>
          </div>
        </div>
        <p className="mt-3 text-center text-xs text-muted">Illustrative dashboard preview</p>
      </ScrollReveal>
    </div>
  </section>;
}
