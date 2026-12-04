import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { VisitSlotForm, VisitResponseButton } from "@/components/visit-management";
import { PublishDraftButton } from "@/components/publish-draft-button";
import { MarkListingRentedButton } from "@/components/mark-listing-rented-button";
import { requireLister } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DealerDashboard({ searchParams }: { searchParams: Promise<{ notice?: string; created?: string; updated?: string }> }) {
  const { user, listers } = await requireLister();
  const params = await searchParams;
  const dashboardLabel = listers[0]?.kind === "owner" ? "Homeowner dashboard" : "Property dealer dashboard";
  const dashboardTitle = listers[0]?.kind === "owner" ? "My rental homes" : "My property business";
  const supabase = await createClient();
  const ownLister = listers.find((lister) => lister.profile_id === user.id);
  const [{ data: ownerProfile }, { data: ownListerDetails }, { data: verificationDocument }] = ownLister ? await Promise.all([
    supabase.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle(),
    supabase.from("dealers").select("business_name, about").eq("profile_id", user.id).maybeSingle(),
    supabase.from("lister_verification_documents").select("dealer_id").eq("dealer_id", user.id).maybeSingle(),
  ]) : [{ data: null }, { data: null }, { data: null }];
  const ownerName = ownerProfile?.full_name?.trim() ?? "";
  const ownerPhone = ownerProfile?.phone?.trim() ?? "";
  const ownerPhoneDigits = ownerPhone.replace(/\D/g, "");
  const isProfileComplete = Boolean(
    ownLister && ownerName.length >= 2 && ownerName.length <= 120 &&
    ownerPhone.length <= 32 && /^[+\d\s().-]+$/.test(ownerPhone) && ownerPhoneDigits.length >= 7 && ownerPhoneDigits.length <= 15 &&
    (ownListerDetails?.business_name?.trim().length ?? 0) >= 2 &&
    (ownListerDetails?.business_name?.trim().length ?? 0) <= 160 &&
    (ownListerDetails?.about?.trim().length ?? 0) >= 20 &&
    (ownListerDetails?.about?.trim().length ?? 0) <= 2000 && verificationDocument,
  );
  const dealerIds = listers.map((lister) => lister.profile_id);
  const listerById = new Map(listers.map((lister) => [lister.profile_id, lister]));
  const [{ data: listings }, { data: visits }, { data: enquiries }] = await Promise.all([
    supabase.from("listings").select("id, dealer_id, title, rent, status, area_id, views, created_at").in("dealer_id", dealerIds).order("created_at", { ascending: false }),
    supabase.from("visits").select("id, listing_id, dealer_id, tenant_id, slot_id, status, note, created_at").in("dealer_id", dealerIds).order("created_at", { ascending: false }).limit(30),
    supabase.from("enquiries").select("id, listing_id, dealer_id, tenant_id, kind, state, created_at").in("dealer_id", dealerIds).order("created_at", { ascending: false }).limit(30),
  ]);
  const listingIdsForCards = (listings ?? []).map((listing) => listing.id);
  const [{ data: listingAreas }, { data: listingPhotos }] = await Promise.all([
    listingIdsForCards.length ? supabase.from("areas").select("id, name").in("id", [...new Set((listings ?? []).map((listing) => listing.area_id))]) : Promise.resolve({ data: [] }),
    listingIdsForCards.length ? supabase.from("listing_photos").select("listing_id, path, sort").in("listing_id", listingIdsForCards).order("sort") : Promise.resolve({ data: [] }),
  ]);
  const areaNames = new Map((listingAreas ?? []).map((area) => [area.id, area.name]));
  const photoByListing = new Map<string, string>();
  for (const photo of listingPhotos ?? []) if (!photoByListing.has(photo.listing_id)) photoByListing.set(photo.listing_id, supabase.storage.from("listing-photos").getPublicUrl(photo.path).data.publicUrl);
  const listingIds = [...new Set([...(visits ?? []).map((visit) => visit.listing_id), ...(enquiries ?? []).map((enquiry) => enquiry.listing_id)])];
  const tenantIds = [...new Set([...(visits ?? []).map((visit) => visit.tenant_id), ...(enquiries ?? []).map((enquiry) => enquiry.tenant_id)])];
  const [{ data: relatedListings }, { data: tenantProfiles }] = await Promise.all([
    listingIds.length ? supabase.from("listings").select("id, title").in("id", listingIds) : Promise.resolve({ data: [] }),
    tenantIds.length ? supabase.from("profiles").select("id, full_name, phone").in("id", tenantIds) : Promise.resolve({ data: [] }),
  ]);
  const titles = new Map((relatedListings ?? []).map((row) => [row.id, row.title]));
  const contacts = new Map((tenantProfiles ?? []).map((row) => [row.id, row]));
  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell pb-14 pt-8">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">{dashboardLabel}</p><h1 className="mt-2 text-3xl font-extrabold">{dashboardTitle}</h1><p className="mt-2 text-sm text-muted">{listers.length === 1 ? listers[0].business_name : `${listers.length} property profiles`}</p></div><div className="flex items-center gap-3"><RealtimeRefresh tables={["enquiries", "visits", "listings"]}/><Link className="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark" href="/dealer/new">Add a rental home</Link></div></div>
    {ownLister && !isProfileComplete ? <aside className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950"><div><h2 className="font-bold">Complete your property profile to publish homes</h2><p className="mt-1 text-sm leading-6">Add your full name, phone, public profile name, introduction, and private CNIC photo. Your existing homes remain available.</p></div><Link className="inline-flex min-h-11 items-center rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-bold text-amber-950 transition hover:bg-amber-100" href="/profile">Complete profile</Link></aside> : null}
    {params.created ? <p className="mt-4 rounded-xl bg-brand-light p-4 text-sm text-brand-dark">Your home was added.</p> : null}{params.updated ? <p className="mt-4 rounded-xl bg-brand-light p-4 text-sm text-brand-dark">Your listing changes were saved.</p> : null}{params.notice ? <p className="mt-4 rounded-xl bg-brand-light p-4 text-sm leading-6 text-brand-dark">{params.notice}</p> : null}
    <section className="mt-8"><div className="mb-4"><h2 className="text-xl font-bold">Your homes</h2><p className="mt-1 text-sm text-muted">Drafts are private. Published homes appear in renter search.</p></div>{listings?.length ? <div className={`grid gap-4 ${listings.length > 1 ? "sm:grid-cols-2" : ""}`}>{listings.map((listing) => { const lister = listerById.get(listing.dealer_id); const homeHref = listing.status === "draft" ? `/dealer/listings/${listing.id}/edit` : `/p/${listing.id}`; const photoUrl = photoByListing.get(listing.id); return <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm" key={listing.id}><Link aria-label={`${listing.status === "draft" ? "Edit" : "View"} ${listing.title}`} className="group grid grid-cols-[104px_minmax(0,1fr)] gap-4 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:grid-cols-[132px_minmax(0,1fr)]" href={homeHref}><div className="aspect-square overflow-hidden rounded-xl bg-brand-light">{photoUrl ? <div aria-label={`Photo for ${listing.title}`} className="h-full w-full bg-cover bg-center transition group-hover:scale-105" role="img" style={{ backgroundImage: `url("${photoUrl.replaceAll('"', '')}")` }} /> : <div aria-label="No home photo" className="grid h-full place-items-center text-4xl text-brand/40" role="img">⌂</div>}</div><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="line-clamp-2 font-bold">{listing.title}</h3><span className="rounded-full bg-brand-light px-2.5 py-1 text-xs font-bold capitalize text-brand-dark">{listing.status}</span></div><p className="mt-2 text-sm text-muted">{areaNames.get(listing.area_id) ?? "Multan"} · Rs {listing.rent.toLocaleString()} / month · {lister?.business_name}</p><p className="mt-2 text-xs text-muted">{listing.status === "active" ? `${listing.views} views · Public details` : listing.status === "draft" ? "Private draft · select Edit to update details or photos" : "No longer shown in renter search"}</p></div></Link><div className="flex flex-wrap gap-2 border-t border-line px-4 py-3">{listing.status === "draft" && lister?.status === "approved" ? <PublishDraftButton listingId={listing.id}/> : null}{["draft", "active"].includes(listing.status) ? <Link className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 py-2 text-sm font-bold text-brand-dark hover:bg-brand-light" href={`/dealer/listings/${listing.id}/edit`}>Edit details and photos</Link> : null}{listing.status === "active" ? <MarkListingRentedButton listingId={listing.id} title={listing.title}/> : null}</div></article>; })}</div> : <div className="rounded-2xl border border-dashed border-line p-7 text-sm text-muted"><p>You have not added a rental home yet.</p><Link className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-brand px-4 font-bold text-white transition hover:bg-brand-dark" href="/dealer/new">Add your first rental</Link></div>}</section>
    <section className="mt-9 grid gap-5 lg:grid-cols-2">{listers.map((lister) => <VisitSlotForm dealerId={lister.profile_id} key={lister.profile_id} listerName={lister.business_name}/>)}<div className="rounded-2xl border border-line bg-white p-5"><h2 className="font-bold">Visit requests</h2>{visits?.length ? <ul className="mt-4 divide-y divide-line">{visits.map((visit) => <li className="py-4" key={visit.id}><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{titles.get(visit.listing_id) ?? "Your home"}</p><p className="mt-1 text-xs text-muted">{listerById.get(visit.dealer_id)?.business_name} · {visit.status} · {new Date(visit.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</p>{visit.note ? <p className="mt-2 text-sm text-muted">{visit.note}</p> : null}</div>{visit.status === "pending" ? <div className="flex gap-2"><VisitResponseButton visitId={visit.id} status="confirmed"/><VisitResponseButton visitId={visit.id} status="declined"/></div> : null}</div></li>)}</ul> : <p className="mt-3 text-sm text-muted">No visit requests yet.</p>}</div></section>
    <section className="mt-5 rounded-2xl border border-line bg-white p-5"><h2 className="font-bold">Contact requests</h2>{enquiries?.length ? <ul className="mt-3 divide-y divide-line">{enquiries.map((enquiry) => <li className="flex flex-wrap justify-between gap-2 py-3 text-sm" key={enquiry.id}><div><p className="font-semibold">{titles.get(enquiry.listing_id) ?? "Your home"} · {enquiry.kind === "visit" ? "visit follow-up" : "contact request"}</p><p className="mt-1 text-muted">{contacts.get(enquiry.tenant_id)?.full_name || "Basera member"} · {listerById.get(enquiry.dealer_id)?.business_name}</p>{contacts.get(enquiry.tenant_id)?.phone ? <a className="mt-1 inline-block font-semibold text-brand underline underline-offset-2" href={`tel:${contacts.get(enquiry.tenant_id)?.phone}`}>{contacts.get(enquiry.tenant_id)?.phone}</a> : <p className="mt-1 text-xs text-muted">No phone number shared</p>}</div><span className="text-muted">{new Date(enquiry.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">No contact requests yet.</p>}</section>
  </div></main>;
}
