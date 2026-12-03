import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { VisitSlotForm, VisitResponseButton } from "@/components/visit-management";
import { PublishDraftButton } from "@/components/publish-draft-button";
import { requireLister } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DealerDashboard({ searchParams }: { searchParams: Promise<{ notice?: string; created?: string }> }) {
  const { listers } = await requireLister();
  const params = await searchParams;
  const supabase = await createClient();
  const dealerIds = listers.map((lister) => lister.profile_id);
  const listerById = new Map(listers.map((lister) => [lister.profile_id, lister]));
  const [{ data: listings }, { data: visits }, { data: enquiries }] = await Promise.all([
    supabase.from("listings").select("id, dealer_id, title, rent, status, created_at").in("dealer_id", dealerIds).order("created_at", { ascending: false }),
    supabase.from("visits").select("id, listing_id, dealer_id, tenant_id, slot_id, status, note, created_at").in("dealer_id", dealerIds).order("created_at", { ascending: false }).limit(30),
    supabase.from("enquiries").select("id, listing_id, dealer_id, tenant_id, kind, state, created_at").in("dealer_id", dealerIds).order("created_at", { ascending: false }).limit(30),
  ]);
  const listingIds = [...new Set([...(visits ?? []).map((visit) => visit.listing_id), ...(enquiries ?? []).map((enquiry) => enquiry.listing_id)])];
  const tenantIds = [...new Set([...(visits ?? []).map((visit) => visit.tenant_id), ...(enquiries ?? []).map((enquiry) => enquiry.tenant_id)])];
  const [{ data: relatedListings }, { data: tenantProfiles }] = await Promise.all([
    listingIds.length ? supabase.from("listings").select("id, title").in("id", listingIds) : Promise.resolve({ data: [] }),
    tenantIds.length ? supabase.from("profiles").select("id, full_name, phone").in("id", tenantIds) : Promise.resolve({ data: [] }),
  ]);
  const titles = new Map((relatedListings ?? []).map((row) => [row.id, row.title]));
  const contacts = new Map((tenantProfiles ?? []).map((row) => [row.id, row]));
  const pendingProfiles = listers.filter((lister) => lister.status !== "approved");

  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell pb-14 pt-8">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Lister dashboard</p><h1 className="mt-2 text-3xl font-extrabold">My listings</h1><p className="mt-2 text-sm text-muted">Managing {listers.length === 1 ? listers[0].business_name : `${listers.length} lister profiles`}</p></div><div className="flex items-center gap-3"><RealtimeRefresh tables={["enquiries", "visits", "listings"]}/><Link className="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white" href="/dealer/new">Add a home</Link></div></div>
    {pendingProfiles.length ? <div className="mt-6 grid gap-3">{pendingProfiles.map((lister) => <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5" key={lister.profile_id}><p className="font-bold text-amber-950">{lister.business_name} · profile review: {lister.status}</p><p className="mt-1 text-sm leading-6 text-amber-900">You can prepare drafts now. Basera staff must approve this profile before its listings appear in public search.</p></div>)}</div> : null}
    {params.created ? <p className="mt-4 rounded-xl bg-brand-light p-4 text-sm text-brand-dark">Your home was added.</p> : null}{params.notice ? <p className="mt-4 rounded-xl bg-brand-light p-4 text-sm leading-6 text-brand-dark">{params.notice}</p> : null}
    <section className="mt-8"><div className="mb-4"><h2 className="text-xl font-bold">Your homes</h2><p className="mt-1 text-sm text-muted">Drafts stay private. Active homes appear in renter search.</p></div>{listings?.length ? <div className="grid gap-3 sm:grid-cols-2">{listings.map((listing) => { const lister = listerById.get(listing.dealer_id); return <article className="rounded-2xl border border-line bg-white p-5" key={listing.id}><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold">{listing.title}</h3><p className="mt-1 text-sm text-muted">Rs {listing.rent.toLocaleString()} / month · {lister?.business_name}</p></div><span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold capitalize text-brand-dark">{listing.status}</span></div>{listing.status === "active" ? <Link className="mt-4 inline-block text-sm font-semibold text-brand underline underline-offset-4" href={`/p/${listing.id}`}>View public page</Link> : listing.status === "draft" && lister?.status === "approved" ? <PublishDraftButton listingId={listing.id}/> : listing.status === "draft" ? <p className="mt-4 text-sm text-muted">You can publish this draft after its profile is approved.</p> : null}</article>; })}</div> : <div className="rounded-2xl border border-dashed border-line p-7 text-sm text-muted">You have not added a home yet.</div>}</section>
    <section className="mt-9 grid gap-5 lg:grid-cols-2">{listers.map((lister) => <VisitSlotForm dealerId={lister.profile_id} key={lister.profile_id} listerName={lister.business_name}/>)}<div className="rounded-2xl border border-line bg-white p-5"><h2 className="font-bold">Visit requests</h2>{visits?.length ? <ul className="mt-4 divide-y divide-line">{visits.map((visit) => <li className="py-4" key={visit.id}><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{titles.get(visit.listing_id) ?? "Your home"}</p><p className="mt-1 text-xs text-muted">{listerById.get(visit.dealer_id)?.business_name} · {visit.status} · {new Date(visit.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</p>{visit.note ? <p className="mt-2 text-sm text-muted">{visit.note}</p> : null}</div>{visit.status === "pending" ? <div className="flex gap-2"><VisitResponseButton visitId={visit.id} status="confirmed"/><VisitResponseButton visitId={visit.id} status="declined"/></div> : null}</div></li>)}</ul> : <p className="mt-3 text-sm text-muted">No visit requests yet.</p>}</div></section>
    <section className="mt-5 rounded-2xl border border-line bg-white p-5"><h2 className="font-bold">Contact requests</h2>{enquiries?.length ? <ul className="mt-3 divide-y divide-line">{enquiries.map((enquiry) => <li className="flex flex-wrap justify-between gap-2 py-3 text-sm" key={enquiry.id}><div><p className="font-semibold">{titles.get(enquiry.listing_id) ?? "Your home"} · {enquiry.kind === "visit" ? "visit follow-up" : "call request"}</p><p className="mt-1 text-muted">{contacts.get(enquiry.tenant_id)?.full_name || "Basera member"} · {listerById.get(enquiry.dealer_id)?.business_name}</p>{contacts.get(enquiry.tenant_id)?.phone ? <a className="mt-1 inline-block font-semibold text-brand underline underline-offset-2" href={`tel:${contacts.get(enquiry.tenant_id)?.phone}`}>{contacts.get(enquiry.tenant_id)?.phone}</a> : <p className="mt-1 text-xs text-muted">No phone number shared</p>}</div><span className="text-muted">{new Date(enquiry.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">No contact requests yet.</p>}</section>
  </div></main>;
}
