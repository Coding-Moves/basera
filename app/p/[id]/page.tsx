import { notFound } from "next/navigation";
import { BedDouble, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ListingActions, ReportListingForm } from "@/components/listing-actions";
import { VisitBooker } from "@/components/visit-booker";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { createClient } from "@/lib/supabase/server";
import { getProfile, getSessionUser } from "@/lib/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getSupabasePublicConfig()) return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell py-16"><h1 className="text-3xl font-bold">Property details are being connected</h1></div></main>;
  const supabase = await createClient();
  const { data: listing } = await supabase.from("active_listings").select("*").eq("id", id).maybeSingle();
  if (!listing) notFound();
  const [{ data: area }, { data: dealer }, { data: photos }, { data: slots }] = await Promise.all([
    supabase.from("areas").select("name").eq("id", listing.area_id).maybeSingle(),
    supabase.from("dealers").select("business_name, kind, about").eq("profile_id", listing.dealer_id).maybeSingle(),
    supabase.from("listing_photos").select("id, path, sort").eq("listing_id", listing.id).order("sort"),
    supabase.from("visit_slots").select("id, starts_at, ends_at").eq("dealer_id", listing.dealer_id).eq("is_booked", false).gt("starts_at", new Date().toISOString()).order("starts_at").limit(12),
  ]);
  const user = await getSessionUser();
  const profile = user ? await getProfile(user.id) : null;
  let saved = false;
  if (user && profile?.role === "tenant") {
    const { data } = await supabase.from("saved_listings").select("listing_id").eq("tenant_id", user.id).eq("listing_id", listing.id).maybeSingle();
    saved = Boolean(data);
  }
  const photoUrls = (photos ?? []).map((photo) => supabase.storage.from("listing-photos").getPublicUrl(photo.path).data.publicUrl);
  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell pb-14 pt-4"><div className="mb-4 flex items-center justify-between gap-3"><p className="text-sm text-muted">{area?.name ?? "Multan"}, Multan</p><RealtimeRefresh tables={["listings", "visit_slots"]}/></div><div className="grid gap-3 sm:grid-cols-2">{photoUrls.length ? photoUrls.map((url, index) => <div className={`aspect-[4/3] overflow-hidden rounded-3xl bg-brand-light ${index > 1 ? "hidden sm:block" : ""}`} key={url}><div aria-label={`Home photo ${index + 1}`} className="h-full w-full bg-cover bg-center" role="img" style={{ backgroundImage: `url("${url.replaceAll('"', '')}")` }}/></div>) : <div className="grid aspect-[4/3] place-items-center rounded-3xl bg-brand-light text-6xl text-brand/30">⌂</div>}</div><div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">{listing.type}</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{listing.title}</h1><p className="mt-3 flex items-center gap-2 text-sm text-muted"><MapPin aria-hidden="true" size={16}/>{area?.name ?? "Multan"}, Multan <span aria-hidden="true">·</span> Exact street address shared privately</p><p className="mt-6 whitespace-pre-wrap leading-7 text-muted">{listing.about || "The owner has not added a description yet."}</p><div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 border-y border-line py-5 text-sm font-semibold text-muted"><span>Rs {listing.advance.toLocaleString()} advance</span><span className="inline-flex items-center gap-1"><BedDouble aria-hidden="true" size={16}/>{listing.beds} bedrooms</span><span>{listing.baths} bathrooms</span>{listing.size_text ? <span>{listing.size_text}</span> : null}</div><section className="mt-7"><h2 className="text-lg font-bold">About the {dealer?.kind === "owner" ? "owner" : "dealer"}</h2><p className="mt-2 font-semibold">{dealer?.business_name ?? "Verified Basera member"}</p>{dealer?.about ? <p className="mt-1 text-sm leading-6 text-muted">{dealer.about}</p> : null}</section><ListingActions canUseRenterActions={!user || profile?.role === "tenant"} dealerId={listing.dealer_id} initialPhone={profile?.phone ?? ""} initialSaved={saved} listingId={listing.id} nextPath={`/p/${listing.id}`}/><ReportListingForm listingId={listing.id}/></div><aside className="space-y-4"><div className="rounded-3xl border border-line bg-white p-6 shadow-sm"><p className="text-2xl font-extrabold text-brand-dark">Rs {listing.rent.toLocaleString()}<span className="ml-1 text-sm font-semibold text-muted">/ month</span></p><p className="mt-2 text-sm text-muted">Posted {new Date(listing.published_at ?? listing.created_at).toLocaleDateString("en-PK", { dateStyle: "medium" })}</p></div>{!user || profile?.role === "tenant" ? <VisitBooker listingId={listing.id} slots={slots ?? []}/> : <p className="rounded-2xl bg-white p-4 text-sm leading-6 text-muted">Viewings are available to renter accounts.</p>}</aside></div></div></main>;
}
