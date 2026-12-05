import Link from "next/link";
import { CalendarDays, Clock3 } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { RetryNotice } from "@/components/retry-notice";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function formatVisitDate(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", ...options }).format(new Date(value));
}

export default async function VisitsPage() {
  const user = await requireUser("/visits");
  const supabase = await createClient();
  const [{ data: visits, error: visitsError }, { data: enquiries, error: enquiriesError }] = await Promise.all([
    supabase.from("visits").select("id, listing_id, dealer_id, slot_id, status, note, created_at").eq("tenant_id", user.id).order("created_at", { ascending: false }),
    supabase.from("enquiries").select("id, listing_id, created_at, kind").eq("tenant_id", user.id).neq("kind", "visit").order("created_at", { ascending: false }),
  ]);
  const ids = [...new Set([...(visits ?? []).map((visit) => visit.listing_id), ...(enquiries ?? []).map((enquiry) => enquiry.listing_id)])];
  const [{ data: listings, error: listingsError }, { data: slots, error: slotsError }] = await Promise.all([
    ids.length ? supabase.from("listings").select("id, title, rent").in("id", ids) : Promise.resolve({ data: [], error: null }),
    visits?.length ? supabase.from("visit_slots").select("id, starts_at, ends_at").in("id", visits.map((visit) => visit.slot_id)) : Promise.resolve({ data: [], error: null }),
  ]);
  const visitsUnavailable = Boolean(visitsError || slotsError);
  const anyLoadError = Boolean(visitsError || enquiriesError || listingsError || slotsError);
  const listingById = new Map((listings ?? []).map((listing) => [listing.id, listing]));
  const slotById = new Map((slots ?? []).map((slot) => [slot.id, slot]));
  const now = Date.now();
  const upcoming = (visits ?? []).filter((visit) => ["pending", "confirmed"].includes(visit.status) && (slotById.get(visit.slot_id)?.starts_at ? new Date(slotById.get(visit.slot_id)!.starts_at).getTime() >= now : false)).sort((a, b) => new Date(slotById.get(a.slot_id)?.starts_at ?? 0).getTime() - new Date(slotById.get(b.slot_id)?.starts_at ?? 0).getTime());
  const upcomingIds = new Set(upcoming.map((visit) => visit.id));
  const past = (visits ?? []).filter((visit) => !upcomingIds.has(visit.id)).sort((a, b) => new Date(slotById.get(b.slot_id)?.starts_at ?? 0).getTime() - new Date(slotById.get(a.slot_id)?.starts_at ?? 0).getTime());

  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell py-8 sm:py-10">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Your account</p><h1 className="mt-2 text-3xl font-extrabold">Visits and requests</h1><p className="mt-2 text-sm text-muted">Keep up with viewing times and messages you have sent to owners.</p></div><RealtimeRefresh tables={["visits", "enquiries"]}/></div>
    {anyLoadError ? <div className="mb-6"><RetryNotice href="/visits" message="Some account activity could not be loaded. Refresh to check your latest visits and messages."/></div> : null}
    <section aria-labelledby="upcoming-visits-title"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold" id="upcoming-visits-title">Upcoming visits</h2><span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand-dark">{upcoming.length}</span></div>
      {visitsUnavailable ? <p className="mt-4 rounded-2xl border border-dashed border-line bg-white p-5 text-sm text-muted">Upcoming visits could not be shown. Try refreshing the page.</p> : upcoming.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{upcoming.map((visit) => { const listing = listingById.get(visit.listing_id); const slot = slotById.get(visit.slot_id); return <article className="rounded-2xl border border-line bg-white p-5 shadow-sm" key={visit.id}><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold">{listing?.title ?? "Rental home"}</h3><p className="mt-1 text-sm text-muted">{listing ? `Rs ${listing.rent.toLocaleString()} / month` : "Viewing request"}</p></div><span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold capitalize text-brand-dark">{visit.status}</span></div><p className="mt-4 flex items-start gap-2 text-sm font-semibold"><CalendarDays aria-hidden="true" className="mt-0.5 shrink-0 text-brand" size={17}/>{slot ? formatVisitDate(slot.starts_at, { weekday: "long", month: "long", day: "numeric" }) : "Viewing time"}</p><p className="mt-1 flex items-center gap-2 text-sm text-muted"><Clock3 aria-hidden="true" className="text-brand" size={16}/>{slot ? `${formatVisitDate(slot.starts_at, { hour: "numeric", minute: "2-digit" })} – ${formatVisitDate(slot.ends_at, { hour: "numeric", minute: "2-digit" })} · Multan time` : "The owner will confirm the time"}</p>{visit.note ? <p className="mt-3 border-t border-line pt-3 text-sm leading-6 text-muted">Your note: {visit.note}</p> : null}</article>; })}</div> : <div className="mt-4 rounded-2xl border border-dashed border-line bg-white/60 p-6"><p className="font-semibold">No upcoming visits</p><p className="mt-1 text-sm text-muted">When you request a viewing, its date and response will show here.</p><Link className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-dark" href="/search">Find a home</Link></div>}
    </section>
    <section aria-labelledby="past-visits-title" className="mt-9"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold" id="past-visits-title">Past and closed visits</h2><span className="rounded-full border border-line bg-white px-3 py-1 text-xs font-bold text-muted">{past.length}</span></div>
      {visitsUnavailable ? <p className="mt-4 rounded-2xl border border-dashed border-line bg-white p-5 text-sm text-muted">Visit history could not be shown. Try refreshing the page.</p> : past.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{past.map((visit) => { const listing = listingById.get(visit.listing_id); const slot = slotById.get(visit.slot_id); return <article className="rounded-2xl border border-line bg-white p-5" key={visit.id}><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold">{listing?.title ?? "Rental home"}</h3><p className="mt-1 text-sm text-muted">{slot ? formatVisitDate(slot.starts_at, { dateStyle: "medium", timeStyle: "short" }) : "Viewing time"}</p></div><span className="rounded-full border border-line bg-page px-3 py-1 text-xs font-bold capitalize text-muted">{visit.status}</span></div>{visit.note ? <p className="mt-3 text-sm text-muted">Your note: {visit.note}</p> : null}</article>; })}</div> : <p className="mt-4 rounded-2xl border border-line bg-white p-5 text-sm text-muted">Your past visits will appear here.</p>}
    </section>
    <section className="mt-9" aria-labelledby="contact-requests-title"><h2 className="text-xl font-bold" id="contact-requests-title">Contact requests</h2>{enquiriesError ? <p className="mt-3 rounded-2xl border border-dashed border-line p-6 text-sm text-muted">Contact requests could not be loaded. Try refreshing the page.</p> : enquiries?.length ? <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white px-5">{enquiries.map((enquiry) => <li className="flex flex-wrap justify-between gap-2 py-4 text-sm" key={enquiry.id}><span className="font-semibold">{listingById.get(enquiry.listing_id)?.title ?? "Rental home"} · {enquiry.kind === "whatsapp" ? "WhatsApp" : "Call"}</span><span className="text-muted">Sent {formatVisitDate(enquiry.created_at, { dateStyle: "medium", timeStyle: "short" })}</span></li>)}</ul> : <p className="mt-3 rounded-2xl border border-dashed border-line p-6 text-sm text-muted">No contact requests yet.</p>}</section>
  </div></main>;
}
