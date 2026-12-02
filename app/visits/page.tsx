import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { requireUser, getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function VisitsPage() {
  const user = await requireUser("/visits");
  const profile = await getProfile(user.id);
  if (!profile?.role) redirect("/welcome");
  if (profile.role === "dealer") redirect("/dealer");
  if (profile.role !== "tenant") redirect("/");
  const supabase = await createClient();
  const [{ data: visits }, { data: enquiries }] = await Promise.all([
    supabase.from("visits").select("id, listing_id, dealer_id, slot_id, status, note, created_at").eq("tenant_id", user.id).order("created_at", { ascending: false }),
    supabase.from("enquiries").select("id, listing_id, created_at, kind").eq("tenant_id", user.id).order("created_at", { ascending: false }),
  ]);
  const ids = [...new Set([...(visits ?? []).map((visit) => visit.listing_id), ...(enquiries ?? []).map((enquiry) => enquiry.listing_id)])];
  const [{ data: listings }, { data: slots }] = await Promise.all([
    ids.length ? supabase.from("listings").select("id, title, rent").in("id", ids) : Promise.resolve({ data: [] }),
    visits?.length ? supabase.from("visit_slots").select("id, starts_at, ends_at").in("id", visits.map((visit) => visit.slot_id)) : Promise.resolve({ data: [] }),
  ]);
  const listingById = new Map((listings ?? []).map((listing) => [listing.id, listing]));
  const slotById = new Map((slots ?? []).map((slot) => [slot.id, slot]));
  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell py-10"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Your renter account</p><h1 className="mt-2 text-3xl font-extrabold">Visits and requests</h1></div><RealtimeRefresh tables={["visits", "enquiries"]}/></div><section><h2 className="text-lg font-bold">Visit requests</h2>{visits?.length ? <div className="mt-3 grid gap-3">{visits.map((visit) => { const listing = listingById.get(visit.listing_id); const slot = slotById.get(visit.slot_id); return <article className="rounded-2xl border border-line bg-white p-5" key={visit.id}><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">{listing?.title ?? "Rental home"}</h3><p className="mt-1 text-sm text-muted">{slot ? new Date(slot.starts_at).toLocaleString("en-PK", { dateStyle: "full", timeStyle: "short" }) : "Viewing time"}</p>{visit.note ? <p className="mt-2 text-sm text-muted">Your note: {visit.note}</p> : null}</div><span className="rounded-full bg-brand-light px-3 py-1.5 text-xs font-bold capitalize text-brand-dark">{visit.status}</span></div></article>; })}</div> : <p className="mt-3 rounded-2xl border border-dashed border-line p-6 text-sm text-muted">You have not requested a visit yet.</p>}</section><section className="mt-9"><h2 className="text-lg font-bold">Contact requests</h2>{enquiries?.length ? <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-white px-5">{enquiries.map((enquiry) => <li className="flex flex-wrap justify-between gap-2 py-4 text-sm" key={enquiry.id}><span>{listingById.get(enquiry.listing_id)?.title ?? "Rental home"}</span><span className="text-muted">Sent {new Date(enquiry.created_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</span></li>)}</ul> : <p className="mt-3 rounded-2xl border border-dashed border-line p-6 text-sm text-muted">No contact requests yet.</p>}</section></div></main>;
}
