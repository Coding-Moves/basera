import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingCard, type ListingCardData } from "@/components/listing-card";
import { HomeSearchForm } from "@/components/home-search-form";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";

type SearchParams = Promise<{ area?: string; type?: string; min?: string; max?: string; beds?: string; baths?: string; page?: string }>;
const pageSize = 24;

const propertyTypes = new Set<Database["public"]["Enums"]["property_type"]>(["house", "portion", "flat", "room", "hostel"]);

function wholeNumber(value: string | undefined): number | null {
  if (!value || !/^\d{1,9}$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const config = getSupabasePublicConfig();
  const rawArea = typeof params.area === "string" ? params.area : "";
  const rawType = typeof params.type === "string" ? params.type : "";
  const rawMin = typeof params.min === "string" ? params.min : "";
  const rawMax = typeof params.max === "string" ? params.max : "";
  const rawBeds = typeof params.beds === "string" ? params.beds : "";
  const rawBaths = typeof params.baths === "string" ? params.baths : "";
  const requestedPage = wholeNumber(params.page);
  const page = requestedPage !== null && requestedPage <= 1000 ? requestedPage : 1;
  const min = wholeNumber(rawMin);
  const max = wholeNumber(rawMax);
  const requestedBeds = wholeNumber(rawBeds);
  const beds = requestedBeds !== null && requestedBeds <= 20 ? requestedBeds : null;
  const requestedBaths = wholeNumber(rawBaths);
  const baths = requestedBaths !== null && requestedBaths <= 20 ? requestedBaths : null;
  const invalidRange = min !== null && max !== null && min > max;
  const isValidType = propertyTypes.has(rawType as Database["public"]["Enums"]["property_type"]);
  let areas: { id: string; name: string; slug: string }[] = [];
  let listings: ListingCardData[] = [];
  let totalResults = 0;
  let loadError = false;
  let invalidArea = false;

  if (config) {
    const supabase = await createClient();
    const { data: areaRows, error: areasError } = await supabase.from("areas").select("id, name, slug").order("name");
    areas = areaRows ?? [];
    const selectedArea = rawArea ? areas.find((area) => area.slug === rawArea) : undefined;
    invalidArea = Boolean(rawArea && !selectedArea && !areasError);
    loadError = Boolean(rawArea && areasError);

    if (!invalidRange && !invalidArea) {
      let query = supabase.from("active_listings").select("id, title, type, area_id, rent, advance, beds, baths, published_at", { count: "exact" }).order("published_at", { ascending: false });
      if (selectedArea) query = query.eq("area_id", selectedArea.id);
      if (isValidType) query = query.eq("type", rawType as Database["public"]["Enums"]["property_type"]);
      if (min !== null) query = query.gte("rent", min);
      if (max !== null) query = query.lte("rent", max);
      if (beds !== null) query = query.gte("beds", beds);
      if (baths !== null) query = query.gte("baths", baths);
      const { data: rows, count, error } = await query.range((page - 1) * pageSize, page * pageSize - 1);
      loadError = loadError || Boolean(error);
      totalResults = count ?? 0;
      const ids = (rows ?? []).map((row) => row.id);
      const photoByListing = new Map<string, string>();
      if (ids.length) {
        const { data: photos } = await supabase.from("listing_photos").select("listing_id, path, sort").in("listing_id", ids).order("sort");
        for (const photo of photos ?? []) if (!photoByListing.has(photo.listing_id)) photoByListing.set(photo.listing_id, supabase.storage.from("listing-photos").getPublicUrl(photo.path).data.publicUrl);
      }
      const areaById = new Map(areas.map((area) => [area.id, area.name]));
      listings = (rows ?? []).map((row) => ({ ...row, area: areaById.get(row.area_id) ?? "Multan", photo: photoByListing.get(row.id) ?? null }));
    }
  }

  const typeLabel: Record<string, string> = { house: "Houses", portion: "Portions", flat: "Flats", room: "Rooms", hostel: "Hostels" };
  const activeFilters = [rawArea ? areas.find((area) => area.slug === rawArea)?.name : null, isValidType ? typeLabel[rawType] : null, min !== null || max !== null ? "rent range" : null, beds !== null ? `${beds}+ bedrooms` : null, baths !== null ? `${baths}+ bathrooms` : null].filter(Boolean);
  const hasSearchFilters = activeFilters.length > 0;
  const pageCount = Math.ceil(totalResults / pageSize);
  const rangeStart = totalResults ? (page - 1) * pageSize + 1 : 0;
  const rangeEnd = Math.min(page * pageSize, totalResults);
  const pageHref = (targetPage: number) => {
    const query = new URLSearchParams();
    if (rawArea) query.set("area", rawArea);
    if (isValidType) query.set("type", rawType);
    if (min !== null) query.set("min", String(min));
    if (max !== null) query.set("max", String(max));
    if (beds !== null) query.set("beds", String(beds));
    if (baths !== null) query.set("baths", String(baths));
    query.set("page", String(targetPage));
    return `/search?${query.toString()}`;
  };

  if (page > 1 && !invalidRange && !invalidArea && !loadError && (pageCount === 0 || page > pageCount)) {
    redirect(pageHref(pageCount || 1));
  }

  return <main className="min-h-screen text-ink">
    <SiteHeader />
    <div className="site-shell pb-14 pt-5 sm:pt-9">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-bold uppercase tracking-[0.17em] text-brand">Rental homes · Multan</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Find your next home</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">Set your preferred area and budget. You can update the filters at any time.</p>
        <div className="mt-6"><HomeSearchForm areas={areas} initialValues={{ area: rawArea, type: isValidType ? rawType : "", min: min?.toString() ?? "", max: max?.toString() ?? "", beds: beds?.toString() ?? "", baths: baths?.toString() ?? "" }} /></div>
      </div>

      <section aria-labelledby="results-title" aria-live="polite" className="mt-9">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold" id="results-title">Homes for rent</h2>
            <p className="mt-1 text-sm text-muted">{activeFilters.length ? activeFilters.join(" · ") : "Available rentals in Multan"}</p>
          </div>
          {config ? <RealtimeRefresh tables={["listings"]} /> : null}
        </div>

        {invalidRange ? <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-danger" role="alert">Your minimum rent is higher than your maximum rent. Change the amount above and search again.</div> : invalidArea ? <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-900" role="status">That neighborhood is not available. Choose an area from the list and search again.</div> : loadError ? <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-900" role="alert">Homes could not be loaded right now. Please try again in a moment.</div> : listings.length ? <>
          <p className="mb-4 text-sm text-muted">Showing {rangeStart}–{rangeEnd} of {totalResults} {totalResults === 1 ? "home" : "homes"}</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}</div>
          {pageCount > 1 ? <nav aria-label="Listings pages" className="mt-8 flex items-center justify-center gap-3">
            {page > 1 ? <Link className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-brand-dark transition hover:bg-brand-light" href={pageHref(page - 1)}>Previous</Link> : <span aria-disabled="true" className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-muted opacity-50">Previous</span>}
            <span aria-current="page" className="px-2 text-sm font-semibold text-muted">Page {page} of {pageCount}</span>
            {page < pageCount ? <Link className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-brand-dark transition hover:bg-brand-light" href={pageHref(page + 1)}>Next</Link> : <span aria-disabled="true" className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-muted opacity-50">Next</span>}
          </nav> : null}
        </> : <div className="rounded-3xl border border-dashed border-line bg-white px-6 py-10 text-center sm:py-14">
          <p className="text-lg font-bold">{config ? "No homes match this search yet" : "Listings are being connected"}</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{config ? "Try another area or widen your budget. New rentals appear here as owners list them." : "This deployment needs its public Supabase project settings to load homes."}</p>
          {hasSearchFilters ? <Link className="mt-5 inline-flex rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-brand-dark transition hover:bg-brand-light" href="/search">Clear filters</Link> : !config ? <Link className="mt-5 inline-flex rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white" href="/login">Sign in</Link> : null}
        </div>}
      </section>
    </div>
    <SiteFooter />
  </main>;
}
