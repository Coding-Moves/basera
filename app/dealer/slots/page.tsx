import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { RetryNotice } from "@/components/retry-notice";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { VisitSlotDeleteButton, VisitSlotForm } from "@/components/visit-management";
import { requireLister } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function formatPakistanDate(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", ...options }).format(new Date(value));
}

function dateParts(value: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(value);
  const get = (key: string) => parts.find((part) => part.type === key)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function shiftDay(day: string, amount: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function getWeekStart(day: string) {
  const date = new Date(`${day}T12:00:00Z`);
  const mondayOffset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - mondayOffset);
  return date.toISOString().slice(0, 10);
}

function isValidDay(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function localMidnightUtc(day: string) {
  return new Date(`${day}T00:00:00+05:00`).toISOString();
}

function dayLabel(day: string) {
  return formatPakistanDate(`${day}T12:00:00Z`, { weekday: "short", month: "short", day: "numeric" });
}

export default async function DealerSlotsPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const { listers } = await requireLister();
  const params = await searchParams;
  const requestedDay = isValidDay(params.week) ? params.week : dateParts(new Date());
  const weekStart = getWeekStart(requestedDay);
  const weekEnd = shiftDay(weekStart, 7);
  const startAt = localMidnightUtc(weekStart);
  const endAt = localMidnightUtc(weekEnd);
  const dealerIds = listers.map((lister) => lister.profile_id);
  const supabase = await createClient();
  const { data: slots, error: slotsError } = await supabase.from("visit_slots")
    .select("id, dealer_id, starts_at, ends_at, is_booked")
    .in("dealer_id", dealerIds)
    .gte("starts_at", startAt)
    .lt("starts_at", endAt)
    .order("starts_at");
  const slotIds = (slots ?? []).filter((slot) => slot.is_booked).map((slot) => slot.id);
  const { data: visits, error: visitsError } = slotIds.length
    ? await supabase.from("visits").select("slot_id, listing_id, status").in("slot_id", slotIds)
    : { data: [], error: null };
  const listingIds = [...new Set((visits ?? []).map((visit) => visit.listing_id))];
  const { data: listings, error: listingsError } = listingIds.length
    ? await supabase.from("listings").select("id, title").in("id", listingIds)
    : { data: [], error: null };
  const detailsLoadError = Boolean(visitsError || listingsError);
  const listingById = new Map((listings ?? []).map((listing) => [listing.id, listing.title]));
  const visitBySlot = new Map((visits ?? []).map((visit) => [visit.slot_id, visit]));
  const listerById = new Map(listers.map((lister) => [lister.profile_id, lister]));
  const days = Array.from({ length: 7 }, (_, index) => shiftDay(weekStart, index));
  const slotsByDay = new Map(days.map((day) => [day, (slots ?? []).filter((slot) => dateParts(new Date(slot.starts_at)) === day)]));

  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell py-8 sm:py-10">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><Link className="text-sm font-semibold text-brand underline underline-offset-4" href="/dealer">Back to my listings</Link><p className="mt-5 text-xs font-bold uppercase tracking-[0.14em] text-brand">Viewing schedule</p><h1 className="mt-2 text-3xl font-extrabold">Open times for visits</h1><p className="mt-2 max-w-xl text-sm leading-6 text-muted">Add a time renters can request. Taken times stay visible to you and cannot be removed.</p></div><RealtimeRefresh label="Schedule is live" tables={["visit_slots", "visits"]}/></div>
    <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section aria-labelledby="week-title" className="min-w-0 rounded-3xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Week of</p><h2 className="mt-1 text-lg font-bold" id="week-title">{dayLabel(weekStart)} – {dayLabel(shiftDay(weekEnd, -1))}</h2></div><div className="flex gap-2"><Link aria-label="Previous week" className="grid size-11 place-items-center rounded-xl border border-line hover:bg-page" href={`/dealer/slots?week=${shiftDay(weekStart, -7)}`}><ChevronLeft aria-hidden="true" size={18}/></Link><Link aria-label="Next week" className="grid size-11 place-items-center rounded-xl border border-line hover:bg-page" href={`/dealer/slots?week=${shiftDay(weekStart, 7)}`}><ChevronRight aria-hidden="true" size={18}/></Link></div></div>
        {slotsError || detailsLoadError ? <div className="mt-5"><RetryNotice href={`/dealer/slots?week=${weekStart}`} message={slotsError ? "The viewing schedule could not be loaded. Refresh to check the latest availability." : "Some visit details could not be loaded. Refresh to see the latest schedule information."}/></div> : null}
        {slotsError ? null : <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{days.map((day) => { const daySlots = slotsByDay.get(day) ?? []; return <section className="min-h-40 rounded-2xl border border-line bg-page/60 p-3" key={day}><div className="flex items-center justify-between gap-2"><h3 className="font-bold">{dayLabel(day)}</h3><span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-muted">{daySlots.length} {daySlots.length === 1 ? "time" : "times"}</span></div>
          {daySlots.length ? <ul className="mt-3 space-y-2">{daySlots.map((slot) => { const visit = visitBySlot.get(slot.id); const lister = listerById.get(slot.dealer_id); const isPast = new Date(slot.starts_at).getTime() <= Date.now(); return <li className={`rounded-xl border p-3 ${slot.is_booked ? "border-amber-200 bg-amber-50" : isPast ? "border-line bg-slate-50" : "border-line bg-white"}`} key={slot.id}><div className="flex flex-wrap items-center justify-between gap-2"><p className="flex items-center gap-2 text-sm font-bold"><Clock3 aria-hidden="true" className={slot.is_booked ? "text-amber-700" : isPast ? "text-muted" : "text-brand"} size={15}/>{formatPakistanDate(slot.starts_at, { hour: "numeric", minute: "2-digit" })} – {formatPakistanDate(slot.ends_at, { hour: "numeric", minute: "2-digit" })}</p><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${slot.is_booked ? "bg-amber-100 text-amber-900" : isPast ? "bg-page text-muted" : "bg-brand-light text-brand-dark"}`}>{slot.is_booked ? "Booked" : isPast ? "Past" : "Open"}</span></div><p className="mt-1 text-xs text-muted">{lister?.business_name}</p>{visit ? <p className="mt-2 text-xs font-semibold text-amber-900">{listingById.get(visit.listing_id) ?? "Your home"} · {visit.status}</p> : null}{!slot.is_booked ? <div className="mt-2"><VisitSlotDeleteButton dealerId={slot.dealer_id} slotId={slot.id}/></div> : null}</li>; })}</ul> : <p className="mt-5 text-sm text-muted">No times added.</p>}
        </section>; })}</div>}
      </section>
      <aside className="space-y-4"><div className="rounded-3xl border border-line bg-white p-5 shadow-sm"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-brand-light text-brand-dark"><CalendarDays aria-hidden="true" size={19}/></span><div><h2 className="font-bold">Add a viewing time</h2><p className="mt-1 text-xs text-muted">Use Multan local time.</p></div></div></div>{listers.map((lister) => <VisitSlotForm dealerId={lister.profile_id} key={lister.profile_id} listerName={lister.business_name}/>)}</aside>
    </div>
  </div></main>;
}
