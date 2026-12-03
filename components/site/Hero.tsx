import Image from "next/image";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { SearchCard } from "@/components/site/SearchCard";

export function Hero({ areas }: { areas: { name: string; slug: string }[] }) {
  return <section aria-labelledby="home-title" className="home-hero relative isolate flex min-h-[100svh] flex-col overflow-hidden">
    <Image alt="People relaxing together at home" className="home-hero-image absolute inset-0 -z-20 object-cover object-[50%_46%]" fill priority sizes="100vw" src="/images/basera-home-hero.webp" />
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,44,35,0.72)_0%,rgba(6,44,35,0.63)_45%,rgba(6,44,35,0.82)_100%)]" />
    <div aria-hidden="true" className="hero-glow absolute inset-0 -z-10" />
    <div className="site-shell flex min-h-[100svh] w-full flex-1 flex-col px-0 pb-8 pt-24 sm:pb-10 sm:pt-28">
      <div className="hero-copy mx-auto max-w-5xl px-2 text-center text-[#F6F2EA] sm:px-6">
        <p className="hero-eyebrow text-xs font-bold uppercase tracking-[0.18em] text-[#F1D9A7] sm:text-sm">Rental homes in Multan</p>
        <h1 className="hero-title mt-4 text-4xl font-bold leading-[1.02] tracking-[-0.04em] sm:mt-5 sm:text-6xl lg:text-[clamp(3.5rem,6vw,5.5rem)]" id="home-title">Find a place<br className="hidden sm:block" /> to feel at home.</h1>
        <p className="hero-subline mx-auto mt-5 max-w-2xl text-base leading-7 text-[#F6F2EA]/90 sm:text-lg">Search Multan rentals by neighborhood and budget, then arrange a visit with the owner.</p>
        <Link className="hero-cta mt-6 inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 text-sm font-bold text-ink shadow-lg transition hover:-translate-y-0.5 hover:brightness-95" href="#rental-search">Start your search</Link>
      </div>
      <div className="relative z-10 mt-10 w-full px-0 sm:mt-12">
        <SearchCard areas={areas} />
      </div>
      <Link aria-label="Scroll to explore Basera" className="hero-scroll-cue mx-auto mt-6 inline-flex items-center gap-2 text-xs font-semibold text-[#F6F2EA]/85" href="#trust-strip">Scroll to explore <ChevronDown aria-hidden="true" className="animate-bounce" size={17} /></Link>
    </div>
  </section>;
}
