import Image from "next/image";
import { MapPin, Sparkles } from "lucide-react";
import Link from "next/link";
import { InstallAppButton } from "@/components/install-app-button";

const nextSteps = [
  "Explore rental homes",
  "Speak with local dealers and owners",
  "Arrange a visit that suits your day",
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-page text-ink">
      <div className="site-shell">
        <header className="flex items-center justify-between gap-3 py-6 sm:py-8">
          <Link aria-label="Basera home" className="flex shrink-0 items-center" href="/">
            <Image
              alt="Basera"
              className="h-9 w-auto"
              height={44}
              priority
              src="/brand/basera-logo-horizontal.svg"
              width={204}
            />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              className="hidden min-h-10 items-center rounded-full px-3 text-sm font-semibold text-brand-dark transition hover:bg-brand-light sm:inline-flex"
              href="/docs"
            >
              Docs
            </Link>
            <span className="hidden items-center gap-2 rounded-full border border-line bg-white/70 px-4 py-2 text-sm font-semibold text-muted sm:inline-flex">
              <MapPin aria-hidden="true" size={15} className="text-brand" />
              Multan, Pakistan
            </span>
            <InstallAppButton />
          </div>
        </header>

        <section className="relative grid min-h-[calc(100vh-104px)] items-center pb-14 pt-10 sm:min-h-[calc(100vh-128px)] sm:pb-20 sm:pt-8">
          <div aria-hidden="true" className="hero-orbit hero-orbit-one" />
          <div aria-hidden="true" className="hero-orbit hero-orbit-two" />

          <div className="relative z-10 max-w-3xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#cfe2d9] bg-white/75 px-3.5 py-2 text-[12px] font-bold uppercase tracking-[0.13em] text-brand-dark shadow-sm">
              <span className="size-2 rounded-full bg-accent" />
              A fresh start in Multan
            </div>

            <h1 className="max-w-3xl text-[clamp(3.25rem,10vw,6.5rem)] font-extrabold leading-[0.99] tracking-[-0.075em] text-ink">
              Find a place
              <br />
              to feel <span className="text-brand">at home.</span>
            </h1>

            <p className="mt-7 max-w-xl text-[16px] leading-7 text-muted sm:text-[18px] sm:leading-8">
              Basera is a new way to find a rental home in Multan. We are bringing tenants,
              property owners and local dealers together in one thoughtful place.
            </p>

            <div className="mt-10 grid max-w-xl gap-3 sm:grid-cols-3 sm:gap-4">
              {nextSteps.map((step, index) => (
                <div className="rounded-2xl border border-line bg-white/75 p-4 shadow-[0_8px_28px_rgba(20,32,28,0.035)]" key={step}>
                  <span className="mb-3 grid size-8 place-items-center rounded-xl bg-brand-light text-[12px] font-extrabold text-brand-dark">
                    0{index + 1}
                  </span>
                  <p className="text-[13px] font-semibold leading-5 text-ink">{step}</p>
                </div>
              ))}
            </div>

            <div className="mt-11 flex items-center gap-3 border-t border-line pt-6 text-sm text-muted">
              <span className="grid size-9 place-items-center rounded-full bg-[#f4e6d8] text-accent">
                <Sparkles aria-hidden="true" size={18} />
              </span>
              <p>
                We are getting the foundations ready. <span className="font-semibold text-ink">More soon.</span>
              </p>
            </div>
          </div>

          <div aria-hidden="true" className="hidden lg:block">
            <div className="house-card house-card-back">
              <div className="house-card-image house-card-image-back" />
              <div className="flex items-center justify-between px-5 py-4">
                <div className="space-y-2">
                  <div className="h-2 w-28 rounded-full bg-[#e6e9e5]" />
                  <div className="h-2 w-20 rounded-full bg-[#f0f1ee]" />
                </div>
                <div className="size-9 rounded-full bg-brand-light" />
              </div>
            </div>
            <div className="house-card house-card-front">
              <div className="house-card-image" />
              <div className="p-5">
                <div className="mb-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-ink">Make room for what’s next</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <MapPin aria-hidden="true" size={12} /> A new home in Multan
                    </p>
                  </div>
                  <span className="rounded-full bg-brand-light px-2.5 py-1 text-[10px] font-bold text-brand-dark">
                    YOUR NEXT CHAPTER
                  </span>
                </div>
                <div className="h-px bg-line" />
                <div className="mt-3 flex items-center justify-between text-xs text-muted">
                  <span>Find a place that feels like yours</span>
                  <Sparkles aria-hidden="true" size={15} className="text-accent" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <footer className="flex flex-col gap-2 border-t border-line py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>Basera · A place to call your own</span>
          <div className="flex items-center gap-4">
            <Link className="font-semibold text-brand-dark hover:underline" href="/docs">
              Project docs
            </Link>
            <span>Made for Multan</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
