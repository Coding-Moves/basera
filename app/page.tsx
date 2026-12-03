import Image from "next/image";
import { SiteHeader } from "@/components/site-header";
import { HomeSearchForm } from "@/components/home-search-form";
import { SiteFooter } from "@/components/site-footer";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export default async function Home() {
  const config = getSupabasePublicConfig();
  let areas: { name: string; slug: string }[] = [];

  if (config) {
    const supabase = await createClient();
    const { data } = await supabase.from("areas").select("name, slug").order("name");
    areas = data ?? [];
  }

  return <main className="min-h-screen text-ink">
    <SiteHeader />
    <section aria-labelledby="home-title" className="site-shell pb-8 pt-2 sm:pb-12 sm:pt-4">
      <div className="rounded-[28px] bg-white shadow-[0_24px_70px_rgba(23,43,53,0.14)] sm:rounded-[36px]">
        <div className="relative isolate flex min-h-[370px] items-center justify-center overflow-hidden rounded-t-[28px] px-5 py-12 text-center sm:min-h-[440px] sm:rounded-t-[36px] sm:px-10 sm:py-16 lg:min-h-[540px]">
          <Image alt="" aria-hidden="true" className="z-0 object-cover object-[48%_50%]" fill priority sizes="(max-width: 640px) 100vw, 1160px" src="/images/basera-home-hero.webp" />
          <div aria-hidden="true" className="absolute inset-0 z-10 bg-[linear-gradient(180deg,rgba(10,31,39,0.46)_0%,rgba(15,51,62,0.42)_48%,rgba(17,60,73,0.68)_100%)]" />
          <div aria-hidden="true" className="absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_50%_14%,rgba(255,255,255,0.18),transparent_56%)]" />
          <div className="relative z-20 mx-auto w-full max-w-4xl text-white">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/90 sm:text-sm sm:tracking-[0.2em]">A simpler way to rent in Multan</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-6xl lg:text-7xl" id="home-title">Find a place<br />to feel at home.</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-white/90 sm:mt-5 sm:text-lg sm:leading-7">Search local rentals, compare the details, and arrange a visit with the owner.</p>
          </div>
        </div>
        <div className="relative z-20 px-4 pb-5 sm:px-6 sm:pb-7 lg:-mt-[4.5rem] lg:mx-auto lg:max-w-5xl lg:px-0">
          <HomeSearchForm areas={areas} />
        </div>
      </div>
    </section>
    <SiteFooter />
  </main>;
}
