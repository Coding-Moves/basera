import { BadgeCheck, CalendarCheck2, Camera, Heart } from "lucide-react";

const trustPoints = [
  { label: "4–12 photos on each listing", icon: Camera },
  { label: "Owner profiles reviewed", icon: BadgeCheck },
  { label: "Free for renters", icon: Heart },
  { label: "Request visits online", icon: CalendarCheck2 },
];

export function TrustStrip() {
  return <section aria-label="Basera rental features" className="border-y border-line bg-white/65" id="trust-strip">
    <div className="site-content grid gap-4 py-6 sm:grid-cols-2 sm:py-7 lg:grid-cols-4">
      {trustPoints.map(({ label, icon: Icon }) => <div className="flex items-center gap-3 rounded-2xl px-2 py-2" key={label}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-light text-brand"><Icon aria-hidden="true" size={19} /></span>
        <span className="text-sm font-semibold leading-5 text-ink">{label}</span>
      </div>)}
    </div>
  </section>;
}
