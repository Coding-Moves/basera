import type { Metadata } from "next";
import Link from "next/link";
import { BedDouble, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ListingActions, ReportListingForm } from "@/components/listing-actions";
import { ListingPhotoGallery } from "@/components/listing-photo-gallery";
import { ListingViewTracker } from "@/components/listing-view-tracker";
import { ListingCard, type ListingCardData } from "@/components/listing-card";
import { VisitBooker } from "@/components/visit-booker";
import { RetryNotice } from "@/components/retry-notice";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { createClient } from "@/lib/supabase/server";
import { getListerContexts, getProfile, getSessionUser } from "@/lib/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { amenityOptions, furnishingOptions } from "@/lib/listing-filters";
import { absoluteSiteUrl } from "@/lib/site-url";

type ListingPageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: ListingPageProps): Promise<Metadata> {
  const { id } = await params;
  if (!getSupabasePublicConfig()) return { title: "Rental home | Basera", alternates: { canonical: null }, robots: { index: false, follow: true } };
  const supabase = await createClient();
  const { data: listing } = await supabase.from("active_listings").select("id, title, about, area_id, rent").eq("id", id).maybeSingle();
  if (!listing) return { title: "Home no longer available | Basera", description: "Browse current rental homes on Basera.", alternates: { canonical: null }, robots: { index: false, follow: true } };
  const [{ data: area }, { data: photo }] = await Promise.all([
    supabase.from("areas").select("name").eq("id", listing.area_id).maybeSingle(),
    supabase.from("listing_photos").select("path").eq("listing_id", listing.id).order("sort").limit(1).maybeSingle(),
  ]);
  const title = `${listing.title} for rent in ${area?.name ?? "Multan"} | Basera`;
  const description = listing.about?.trim().slice(0, 160) || `See rent, photos and details for this home in ${area?.name ?? "Multan"}, Multan.`;
  const image = photo ? supabase.storage.from("listing-photos").getPublicUrl(photo.path).data.publicUrl : undefined;
  return {
    title,
    description,
    alternates: { canonical: absoluteSiteUrl(`/p/${listing.id}`) },
    openGraph: { title, description, type: "article", url: absoluteSiteUrl(`/p/${listing.id}`), images: image ? [{ url: image }] : [] },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : [] },
  };
}

export default async function ListingPage({ params }: ListingPageProps) {
  const { id } = await params;
  if (!getSupabasePublicConfig()) return <main className="min-h-screen text-ink"><SiteHeader /><div className="site-shell py-16"><h1 className="text-3xl font-bold">Property details are being connected</h1></div></main>;
  const supabase = await createClient();
  const { data: listing } = await supabase.from("active_listings").select("*").eq("id", id).maybeSingle();
  if (!listing) {
    const { data: rows } = await supabase.from("active_listings").select("id, title, type, area_id, rent, advance, beds, baths, published_at").neq("id", id).order("published_at", { ascending: false }).limit(3);
    const ids = (rows ?? []).map((row) => row.id);
    const [{ data: areas }, { data: photos }] = await Promise.all([
      ids.length ? supabase.from("areas").select("id, name").in("id", [...new Set((rows ?? []).map((row) => row.area_id))]) : Promise.resolve({ data: [] }),
      ids.length ? supabase.from("listing_photos").select("listing_id, path, sort").in("listing_id", ids).order("sort") : Promise.resolve({ data: [] }),
    ]);
    const areaNames = new Map((areas ?? []).map((area) => [area.id, area.name]));
    const photoByListing = new Map<string, string>();
    for (const photo of photos ?? []) if (!photoByListing.has(photo.listing_id)) photoByListing.set(photo.listing_id, supabase.storage.from("listing-photos").getPublicUrl(photo.path).data.publicUrl);
    const similar: ListingCardData[] = (rows ?? []).map((row) => ({ ...row, area: areaNames.get(row.area_id) ?? "Multan", photo: photoByListing.get(row.id) ?? null }));
    return <main className="min-h-screen text-ink"><SiteHeader /><div className="site-shell py-12 sm:py-16"><div className="mx-auto max-w-2xl rounded-3xl border border-line bg-white p-7 text-center shadow-sm sm:p-10"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Listing unavailable</p><h1 className="mt-3 text-3xl font-extrabold">This home is no longer available</h1><p className="mt-3 text-sm leading-6 text-muted">It may have been rented or removed by its owner. You can still browse other homes in Multan.</p><Link className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white" href="/search">Browse available homes</Link></div>{similar.length ? <section className="mt-12"><h2 className="text-xl font-bold">Other homes you might like</h2><div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{similar.map((item) => <ListingCard key={item.id} listing={item} />)}</div></section> : null}</div></main>;
  }

  const [{ data: area }, { data: dealer }, { data: photos }, { data: slots, error: slotsError }] = await Promise.all([
    supabase.from("areas").select("name").eq("id", listing.area_id).maybeSingle(),
    supabase.from("dealers").select("profile_id, business_name, kind, status, about").eq("profile_id", listing.dealer_id).maybeSingle(),
    supabase.from("listing_photos").select("id, path, sort").eq("listing_id", listing.id).order("sort"),
    supabase.from("visit_slots").select("id, starts_at, ends_at, is_booked").eq("dealer_id", listing.dealer_id).gt("starts_at", new Date().toISOString()).order("starts_at").limit(100),
  ]);
  const user = await getSessionUser();
  const profile = user ? await getProfile(user.id) : null;
  const listers = user ? await getListerContexts(user.id) : [];
  const isOwnListing = listers.some((lister) => lister.profile_id === listing.dealer_id);
  let saved = false;
  if (user) {
    const { data } = await supabase.from("saved_listings").select("listing_id").eq("tenant_id", user.id).eq("listing_id", listing.id).maybeSingle();
    saved = Boolean(data);
  }
  const photoUrls = (photos ?? []).map((photo) => supabase.storage.from("listing-photos").getPublicUrl(photo.path).data.publicUrl);
  const furnishing = furnishingOptions.find((option) => option.value === listing.furnishing)?.label ?? listing.furnishing;
  const amenities = listing.amenities.map((key) => amenityOptions.find((option) => option.value === key)?.label ?? key);

  return <main className="min-h-screen text-ink"><ListingViewTracker listingId={listing.id} /><SiteHeader /><RefreshOnFocus/><div className="site-shell pb-14 pt-4 sm:pt-6"><div className="mb-4 flex items-center justify-between gap-3"><p className="text-sm text-muted">{area?.name ?? "Multan"}, Multan</p><span className="text-xs text-muted">Availability refreshes when you return.</span></div><ListingPhotoGallery photos={photoUrls} title={listing.title} /><div className="mt-7 flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">{listing.type} for rent</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{listing.title}</h1><p className="mt-3 flex items-center gap-2 text-sm text-muted"><MapPin aria-hidden="true" size={16} />{area?.name ?? "Multan"}, Multan <span aria-hidden="true">·</span> Exact street address shared privately</p></div><p className="shrink-0 text-2xl font-extrabold text-brand-dark">Rs {listing.rent.toLocaleString()}<span className="ml-1 text-sm font-semibold text-muted">/ month</span></p></div>
    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]"><div className="order-2 min-w-0 lg:order-1"><section><h2 className="text-xl font-bold">Home details</h2><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4"><div className="rounded-2xl bg-white p-4"><p className="text-xs text-muted">Advance</p><p className="mt-1 font-bold">Rs {listing.advance.toLocaleString()}</p></div><div className="rounded-2xl bg-white p-4"><p className="text-xs text-muted">Bedrooms</p><p className="mt-1 inline-flex items-center gap-1 font-bold"><BedDouble aria-hidden="true" size={16} />{listing.beds}</p></div><div className="rounded-2xl bg-white p-4"><p className="text-xs text-muted">Bathrooms</p><p className="mt-1 font-bold">{listing.baths}</p></div><div className="rounded-2xl bg-white p-4"><p className="text-xs text-muted">Furnishing</p><p className="mt-1 font-bold">{furnishing}</p></div>{listing.size_text ? <div className="rounded-2xl bg-white p-4"><p className="text-xs text-muted">Approximate area</p><p className="mt-1 font-bold">{listing.size_text}</p></div> : null}</div></section>
      {amenities.length ? <section className="mt-8"><h2 className="text-lg font-bold">Home features</h2><ul className="mt-3 flex flex-wrap gap-2">{amenities.map((item) => <li className="rounded-full bg-brand-light px-3 py-2 text-sm font-semibold text-brand-dark" key={item}>{item}</li>)}</ul></section> : null}
      <section className="mt-8"><h2 className="text-lg font-bold">About this home</h2><p className="mt-3 whitespace-pre-wrap leading-7 text-muted">{listing.about || "The owner has not added a description yet."}</p></section>
      <section className="mt-8 rounded-2xl border border-line bg-white p-5"><h2 className="text-lg font-bold">About the {dealer?.kind === "agency" ? "agency" : dealer?.kind === "owner" ? "owner" : "property dealer"}</h2><p className="mt-2 font-semibold">{dealer?.business_name ?? "Basera member"}</p>{dealer?.about ? <p className="mt-1 text-sm leading-6 text-muted">{dealer.about}</p> : null}{dealer?.profile_id && dealer.status === "approved" ? <Link className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-line px-3 py-2 text-sm font-bold text-brand-dark transition hover:bg-brand-light" href={`/lister/${dealer.profile_id}`}>View public profile</Link> : null}<p className="mt-3 text-xs text-muted">Posted {new Date(listing.published_at ?? listing.created_at).toLocaleDateString("en-PK", { dateStyle: "medium" })}</p></section>
      <ReportListingForm isOwnListing={isOwnListing} listingId={listing.id} /></div>
      <aside className="order-1 space-y-4 self-start lg:sticky lg:top-24 lg:order-2"><div className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Interested in this home?</p><ListingActions initialPhone={profile?.phone ?? ""} initialSaved={saved} isOwnListing={isOwnListing} listingId={listing.id} listingTitle={listing.title} nextPath={`/p/${listing.id}`} /></div>{!isOwnListing ? slotsError ? <RetryNotice href={`/p/${listing.id}`} message="Viewing times could not be checked. Refresh this home before requesting a visit."/> : <VisitBooker listingId={listing.id} slots={slots ?? []} /> : <p className="rounded-2xl bg-white p-4 text-sm leading-6 text-muted">Viewing requests are available for other homes.</p>}</aside></div></div></main>;
}
