import type { Metadata } from "next";
import { AreaTiles } from "@/components/site/AreaTiles";
import { FeaturedHomes } from "@/components/site/FeaturedHomes";
import { FinalCta } from "@/components/site/FinalCta";
import { Footer } from "@/components/site/Footer";
import { ForDealers } from "@/components/site/ForDealers";
import { Hero } from "@/components/site/Hero";
import { HowItWorks } from "@/components/site/HowItWorks";
import { Navbar } from "@/components/site/Navbar";
import { PackagesTeaser } from "@/components/site/PackagesTeaser";
import { TrustStrip } from "@/components/site/TrustStrip";
import { VerifiedPhotos } from "@/components/site/VerifiedPhotos";
import { landingAreas } from "@/lib/landing-data";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Rental homes in Multan, Pakistan",
  description: "Explore rental homes in Multan, compare neighborhoods and rent, and connect with local owners on Basera.",
  alternates: { canonical: "/" },
};

export default async function Home() {
  let areas: { name: string; slug: string }[] = landingAreas.map(({ name, slug }) => ({ name, slug }));

  if (getSupabasePublicConfig()) {
    const supabase = await createClient();
    const { data } = await supabase.from("areas").select("name, slug").order("name");
    if (data?.length) areas = data;
  }

  return <main className="min-h-screen overflow-clip text-ink">
    <Navbar overlayOnTop />
    <Hero areas={areas} />
    <TrustStrip />
    <HowItWorks />
    <FeaturedHomes />
    <AreaTiles />
    <VerifiedPhotos />
    <ForDealers />
    <PackagesTeaser />
    <FinalCta />
    <Footer />
  </main>;
}
