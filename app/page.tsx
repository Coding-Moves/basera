import Link from "next/link";
import { MapPin, Search } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ListingCard, type ListingCardData } from "@/components/listing-card";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

type SearchParams = Promise<{ q?: string; area?: string; min?: string; max?: string }>;

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const config = getSupabasePublicConfig();
  let listings: ListingCardData[] = [];
  let areas: { id: string; name: string; slug: string }[] = [];
  if (config) {
    const supabase = await createClient();
    const { data: areaRows } = await supabase.from("areas").select("id, name, slug").order("name");
    areas = areaRows ?? [];
    const selectedArea = areas.find((area) => area.slug === params.area);
    let query = supabase.from("active_listings").select("id, title, type, area_id, rent, advance, beds, baths, published_at").order("published_at", { ascending: false }).limit(24);
    if (selectedArea) query = query.eq("area_id", selectedArea.id);
    const min = Number(params.min); const max = Number(params.max);
    if (Number.isFinite(min) && min > 0) query = query.gte("rent", min);
    if (Number.isFinite(max) && max > 0) query = query.lte("rent", max);
    const term = params.q?.trim().replace(/[,%()]/g, " ").slice(0, 60);
    if (term) query = query.ilike("title", `%${term}%`);
    const { data: rows } = await query;
    const ids = (rows ?? []).map((row) => row.id);
    const photoByListing = new Map<string, string>();
    if (ids.length) {
      const { data: photos } = await supabase.from("listing_photos").select("listing_id, path, sort").in("listing_id", ids).order("sort");
      for (const photo of photos ?? []) if (!photoByListing.has(photo.listing_id)) photoByListing.set(photo.listing_id, supabase.storage.from("listing-photos").getPublicUrl(photo.path).data.publicUrl);
    }
    const areaById = new Map(areas.map((area) => [area.id, area.name]));
    listings = (rows ?? []).map((row) => ({ ...row, area: areaById.get(row.area_id) ?? "Multan", photo: photoByListing.get(row.id) ?? null }));
  }
  return <main className="min-h-screen text-ink"><SiteHeader/>
    <section className="site-shell pb-8 pt-6 sm:pb-12 sm:pt-12"><div className="relative overflow-hidden rounded-[32px] bg-brand px-6 py-10 text-white sm:px-10 sm:py-14"><div aria-hidden="true" className="absolute -right-14 -top-24 size-80 rounded-full border border-white/10"/><div aria-hidden="true" className="absolute -right-2 -top-12 size-64 rounded-full border border-amber-200/20"/><div className="relative max-w-3xl"><p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-100">Made for Multan</p><h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">A place to feel<br className="hidden sm:block"/> at home.</h1><p className="mt-4 max-w-lg text-sm leading-6 text-emerald-50 sm:text-base sm:leading-7">Browse rental homes, save the ones you like, and request a visit directly through Basera.</p><form action="/" className="mt-7 grid gap-3 rounded-2xl bg-white p-3 text-ink sm:grid-cols-[1fr_0.75fr_auto] sm:p-2"><label className="flex items-center gap-2 px-3"><Search aria-hidden="true" className="shrink-0 text-muted" size={17}/><input className="min-h-11 w-full bg-transparent text-sm outline-none" defaultValue={params.q} name="q" placeholder="Search by home title"/></label><label className="flex items-center gap-2 border-t border-line px-3 sm:border-l sm:border-t-0"><MapPin aria-hidden="true" className="shrink-0 text-muted" size={17}/><select className="min-h-11 w-full bg-transparent text-sm outline-none" defaultValue={params.area ?? ""} name="area"><option value="">All Multan</option>{areas.map((area) => <option key={area.id} value={area.slug}>{area.name}</option>)}</select></label><button className="rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white" type="submit">Find homes</button></form></div></div></section>
    <section className="site-shell pb-14"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.13em] text-brand">Rental homes</p><h2 className="mt-2 text-2xl font-extrabold">Available in Multan</h2></div>{config ? <RealtimeRefresh tables={["listings"]}/> : null}</div>{listings.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{listings.map((listing) => <ListingCard key={listing.id} listing={listing}/>)}</div> : <div className="rounded-3xl border border-dashed border-line bg-white/70 px-6 py-12 text-center"><p className="text-lg font-bold">{config ? "No homes match this search yet" : "Listings are being connected"}</p><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{config ? "Try another area or come back soon as owners add their homes." : "The Basera Supabase project is set up. This deployment needs its public project settings to load listings."}</p>{!config ? <Link className="mt-5 inline-flex rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white" href="/login">Sign in</Link> : null}</div>}</section>
    <footer className="site-shell flex flex-col gap-3 border-t border-line py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between"><span>Basera · A place to call your own</span><div className="flex gap-4"><Link className="font-semibold text-brand-dark hover:underline" href="/docs">Project docs</Link><Link className="font-semibold text-brand-dark hover:underline" href="/welcome">List a home</Link></div></footer></main>;
}
