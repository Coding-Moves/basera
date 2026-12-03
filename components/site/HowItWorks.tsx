"use client";

import { CalendarClock, Check, House, MapPin, Search, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ScrollReveal } from "@/components/scroll-reveal";

const steps = [
  { title: "Search at your pace", body: "Choose a neighborhood, set your budget, and narrow the list to the rooms and features you need.", icon: Search },
  { title: "Arrange a visit", body: "When a home feels right, request a viewing from its details page and coordinate with the owner.", icon: CalendarClock },
  { title: "Make your next move", body: "Keep the details, contact requests, and visit updates together in your Basera account.", icon: House },
];

export function HowItWorks() {
  const [activeStep, setActiveStep] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const elements = stepRefs.current.filter((element): element is HTMLDivElement => element !== null);
    if (!elements.length || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const index = Number((visible.target as HTMLElement).dataset.stepIndex);
      if (Number.isInteger(index)) setActiveStep(index);
    }, { threshold: [0.2, 0.45, 0.7], rootMargin: "-20% 0px -28% 0px" });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const active = steps[activeStep] ?? steps[0];

  return <section aria-labelledby="how-it-works-heading" className="bg-white/55 py-20 sm:py-24 lg:py-32" id="how-it-works">
    <div className="site-content">
      <ScrollReveal className="max-w-2xl" direction="left">
        <p className="eyebrow">A simpler way to rent</p>
        <h2 className="section-heading mt-3" id="how-it-works-heading">From first search to front door.</h2>
        <p className="section-copy mt-4">A clear path for renters and the people sharing a home.</p>
      </ScrollReveal>
      <div className="mt-12 grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="space-y-5 lg:space-y-0">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = activeStep === index;
            return <div className={`how-step min-h-[230px] rounded-3xl border p-6 transition-[background-color,border-color,box-shadow] duration-300 sm:p-8 lg:min-h-[42vh] lg:rounded-none lg:border-0 lg:border-l-2 lg:pl-8 ${isActive ? "border-brand bg-white shadow-[0_16px_45px_rgba(15,26,23,0.07)] lg:border-brand lg:bg-transparent lg:shadow-none" : "border-line bg-white/60 lg:border-line lg:bg-transparent"}`} data-step-index={index} key={step.title} ref={(element) => { stepRefs.current[index] = element; }}>
              <div className="flex items-center gap-3 text-sm font-bold text-brand"><span className="grid size-9 place-items-center rounded-xl bg-brand-light"><Icon aria-hidden="true" size={18} /></span><span>0{index + 1}</span></div>
              <h3 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">{step.title}</h3>
              <p className="mt-3 max-w-lg text-base leading-7 text-muted">{step.body}</p>
            </div>;
          })}
        </div>
        <div className="hidden lg:block">
          <div aria-label="Example Basera app screens" className="how-phone sticky top-24 mx-auto max-w-[470px] rounded-[42px] border-[10px] border-[#112B25] bg-[#112B25] p-2 shadow-[0_28px_75px_rgba(15,26,23,0.18)]">
            <div className="relative min-h-[520px] overflow-hidden rounded-[32px] bg-page p-5">
              <div className="mx-auto mb-7 h-5 w-24 rounded-full bg-[#112B25]" />
              <div className="flex items-center justify-between"><span className="font-extrabold tracking-tight text-ink">basera</span><span className="grid size-9 place-items-center rounded-full bg-brand-light text-brand"><Sparkles aria-hidden="true" size={16} /></span></div>
              <div className="mt-8 rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Step 0{activeStep + 1}</p>
                <h4 className="mt-2 text-xl font-bold leading-tight text-ink">{active.title}</h4>
                <p className="mt-2 text-sm leading-6 text-muted">{active.body}</p>
              </div>
              {activeStep === 0 ? <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2 rounded-xl border border-line bg-white p-3 text-sm text-muted"><MapPin aria-hidden="true" className="text-brand" size={16} />Choose a Multan neighborhood</div>
                <div className="grid grid-cols-2 gap-3"><div className="rounded-xl border border-line bg-white p-3 text-xs text-muted">Monthly budget</div><div className="rounded-xl border border-line bg-white p-3 text-xs text-muted">Bedrooms</div></div>
                <div className="rounded-xl bg-brand p-3 text-center text-sm font-bold text-white">Search homes</div>
              </div> : activeStep === 1 ? <div className="mt-4 rounded-2xl border border-line bg-white p-4">
                <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-brand-light text-brand"><CalendarClock aria-hidden="true" size={19} /></span><div><p className="text-sm font-bold">Visit request</p><p className="text-xs text-muted">Choose a time with the owner</p></div></div>
                <div className="mt-4 flex gap-2"><span className="rounded-lg bg-brand-light px-3 py-2 text-xs font-semibold text-brand-dark">Morning</span><span className="rounded-lg border border-line px-3 py-2 text-xs text-muted">Afternoon</span></div>
              </div> : <div className="mt-4 space-y-3 rounded-2xl border border-line bg-white p-4">
                {["Listing details", "Owner contact", "Visit updates"].map((item) => <div className="flex items-center gap-3 text-sm font-semibold" key={item}><span className="grid size-7 place-items-center rounded-full bg-brand-light text-brand"><Check aria-hidden="true" size={15} /></span>{item}</div>)}
              </div>}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-0 h-28 bg-gradient-to-t from-page to-transparent" />
            </div>
          </div>
          <p className="mt-4 text-center text-xs font-semibold text-muted">A preview of the renter flow</p>
        </div>
      </div>
    </div>
  </section>;
}
