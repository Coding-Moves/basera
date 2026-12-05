"use client";

import Image from "next/image";
import { Bath, BatteryFull, BedDouble, CalendarClock, Check, ChevronRight, Heart, House, MapPin, Search, Signal, Wifi } from "lucide-react";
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
    if (!elements.length) return;

    let frame = 0;
    const updateActiveStep = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const center = window.innerHeight / 2;
        const distances = elements.map((element) => {
          const bounds = element.getBoundingClientRect();
          const distance = center < bounds.top ? bounds.top - center : center > bounds.bottom ? center - bounds.bottom : 0;
          return { element, distance };
        });
        const current = distances.reduce((nearest, candidate) => candidate.distance < nearest.distance ? candidate : nearest).element;
        const index = Number(current.dataset.stepIndex);
        if (Number.isInteger(index)) setActiveStep(index);
      });
    };

    window.addEventListener("scroll", updateActiveStep, { passive: true });
    window.addEventListener("resize", updateActiveStep);
    updateActiveStep();
    return () => {
      window.removeEventListener("scroll", updateActiveStep);
      window.removeEventListener("resize", updateActiveStep);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const active = steps[activeStep] ?? steps[0];

  return <section aria-labelledby="how-it-works-heading" className="bg-white/55 py-20 sm:py-24 lg:py-32" id="how-it-works">
    <div className="site-content">
      <ScrollReveal className="max-w-2xl" direction="left">
        <p className="eyebrow">A simpler way to rent</p>
        <h2 className="section-heading mt-3" id="how-it-works-heading">From first search to front door.</h2>
        <p className="section-copy mt-4">A clear path for renters and the people sharing a home.</p>
        <p className="mt-3 text-xs leading-5 text-muted">The phone preview uses sample listing content.</p>
      </ScrollReveal>
      <div className="mt-12 grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="space-y-5 lg:space-y-0">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = activeStep === index;
            return <ScrollReveal className="how-step-reveal" delay={index * 90} direction={index % 2 === 0 ? "left" : "right"} key={step.title}>
              <div aria-current={isActive ? "step" : undefined} className={`how-step min-h-[230px] rounded-3xl border p-6 transition-[background-color,border-color,box-shadow] duration-300 sm:p-8 lg:min-h-[42vh] lg:rounded-none lg:border-0 lg:border-l-2 lg:pl-8 ${isActive ? "border-brand bg-white shadow-[0_16px_45px_rgba(15,26,23,0.07)] lg:border-brand lg:bg-transparent lg:shadow-none" : "border-line bg-white/60 lg:border-line lg:bg-transparent"}`} data-step-index={index} ref={(element) => { stepRefs.current[index] = element; }}>
                <div className="flex items-center gap-3 text-sm font-bold text-brand"><span className="grid size-9 place-items-center rounded-xl bg-brand-light"><Icon aria-hidden="true" size={18} /></span><span>0{index + 1}</span></div>
                <h3 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">{step.title}</h3>
                <p className="mt-3 max-w-lg text-base leading-7 text-muted">{step.body}</p>
              </div>
            </ScrollReveal>;
          })}
        </div>
        <div className="hidden lg:block">
          <div aria-label="Example Basera mobile app screens" className="how-phone sticky top-24 mx-auto rounded-[42px] border-[4px] border-[#27483E] bg-[#27483E] p-1 shadow-[0_24px_64px_rgba(15,26,23,0.17)] ring-1 ring-white/70">
            <div className="phone-screen relative flex h-full min-h-0 flex-col overflow-hidden rounded-[36px] bg-page">
              <div className="phone-status relative flex h-12 shrink-0 items-center justify-between px-5 pt-1 text-[11px] font-bold text-ink">
                <span>9:41</span>
                <span aria-hidden="true" className="phone-island" />
                <span aria-label="Mobile signal, Wi-Fi, battery full" className="flex items-center gap-1.5">
                  <Signal aria-hidden="true" size={14} strokeWidth={2.5} />
                  <Wifi aria-hidden="true" size={15} strokeWidth={2.5} />
                  <BatteryFull aria-hidden="true" size={17} strokeWidth={2.2} />
                </span>
              </div>
              <div className="flex shrink-0 items-center justify-between px-4 pb-3 pt-1">
                <span className="font-extrabold tracking-tight text-ink">basera</span>
                <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-brand-light text-brand"><Heart size={15} /></span>
              </div>
              <div className="min-h-0 flex-1 px-3 pb-4">
                <div className="phone-photo-wrap relative overflow-hidden rounded-2xl">
                  <Image alt="Sample living room interior for the Basera app preview" className="object-cover object-center" fill priority={false} sizes="(min-width: 1024px) 340px, 0px" src="/images/landing/sample-living-room.webp" unoptimized />
                </div>
                <div aria-live="polite" className="phone-step-panel mt-3" key={activeStep}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-brand">Step 0{activeStep + 1} · {active.title}</p>
                  <h4 className="mt-1 text-base font-bold leading-tight text-ink">A comfortable home in Gulgasht</h4>
                  <div className="mt-1 flex items-baseline gap-1 text-sm font-extrabold text-brand-dark">Rs 42,000 <span className="text-[10px] font-medium text-muted">/ month</span></div>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-muted"><span className="inline-flex items-center gap-1"><BedDouble aria-hidden="true" size={13} />2 beds</span><span className="inline-flex items-center gap-1"><Bath aria-hidden="true" size={13} />2 baths</span></div>
                  {activeStep === 0 ? <div className="mt-3 rounded-xl bg-white p-2.5 shadow-sm">
                    <div className="flex items-center gap-2 text-xs font-medium text-ink"><MapPin aria-hidden="true" className="shrink-0 text-brand" size={14} />Gulgasht, Multan</div>
                    <div className="mt-2 flex gap-2"><span className="flex-1 rounded-lg border border-line px-2 py-1.5 text-[10px] text-muted">Rs 30,000 – 60,000</span><span className="rounded-lg border border-line px-2 py-1.5 text-[10px] text-muted">2+ beds</span></div>
                    <div className="mt-2 flex items-center justify-center gap-1 rounded-lg bg-brand px-3 py-2 text-[11px] font-bold text-white"><Search aria-hidden="true" size={13} />Search homes</div>
                  </div> : activeStep === 1 ? <div className="mt-3 rounded-xl bg-white p-3 shadow-sm">
                    <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-brand-light text-brand"><CalendarClock aria-hidden="true" size={15} /></span><div><p className="text-xs font-bold text-ink">Choose a visit time</p><p className="text-[10px] text-muted">The owner will confirm</p></div></div>
                    <div className="mt-2 flex gap-2"><span className="rounded-lg bg-brand-light px-2.5 py-1.5 text-[10px] font-semibold text-brand-dark">Today · 4 PM</span><span className="rounded-lg border border-line px-2.5 py-1.5 text-[10px] text-muted">Pick a time</span></div>
                  </div> : <div className="mt-3 rounded-xl bg-white p-3 shadow-sm">
                    <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-full bg-brand text-white"><Check aria-hidden="true" size={16} /></span><div><p className="text-xs font-bold text-ink">Your request is ready</p><p className="text-[10px] text-muted">Visit details stay in your account</p></div></div>
                    <div className="mt-2 flex items-center justify-between rounded-lg bg-brand-light/70 px-2.5 py-2 text-[10px] font-semibold text-brand-dark">View visit details <ChevronRight aria-hidden="true" size={13} /></div>
                  </div>}
                </div>
              </div>
              <div aria-hidden="true" className="phone-home-indicator" />
            </div>
          </div>
          <p className="mt-4 text-center text-xs font-semibold text-muted">The screen follows each step as you scroll</p>
        </div>
      </div>
    </div>
  </section>;
}
