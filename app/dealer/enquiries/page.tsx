import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { DealerEnquiriesInbox, type InboxContact, type InboxVisit } from "@/components/dealer-enquiries-inbox";
import { RetryNotice } from "@/components/retry-notice";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { SiteHeader } from "@/components/site-header";
import { requireLister } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DealerEnquiriesPage() {
  const { listers } = await requireLister();
  const dealerIds = listers.map((lister) => lister.profile_id);
  const supabase = await createClient();
  const [{ data: enquiries, error: enquiriesError }, { data: visits, error: visitsError }] = await Promise.all([
    supabase.from("enquiries").select("id, listing_id, dealer_id, tenant_id, kind, state, created_at").in("dealer_id", dealerIds).in("kind", ["call", "whatsapp"]).order("created_at", { ascending: false }).limit(100),
    supabase.from("visits").select("id, listing_id, dealer_id, tenant_id, slot_id, status, note, created_at").in("dealer_id", dealerIds).order("created_at", { ascending: false }).limit(100),
  ]);
  const listingIds = [...new Set([...(enquiries ?? []).map((item) => item.listing_id), ...(visits ?? []).map((item) => item.listing_id)])];
  const tenantIds = [...new Set([...(enquiries ?? []).map((item) => item.tenant_id), ...(visits ?? []).map((item) => item.tenant_id)])];
  const slotIds = [...new Set((visits ?? []).map((item) => item.slot_id))];
  const [{ data: listings, error: listingsError }, { data: profiles, error: profilesError }, { data: slots, error: slotsError }] = await Promise.all([
    listingIds.length ? supabase.from("listings").select("id, title").in("id", listingIds) : Promise.resolve({ data: [], error: null }),
    tenantIds.length ? supabase.from("profiles").select("id, full_name, phone").in("id", tenantIds) : Promise.resolve({ data: [], error: null }),
    slotIds.length ? supabase.from("visit_slots").select("id, starts_at, ends_at").in("id", slotIds) : Promise.resolve({ data: [], error: null }),
  ]);
  const loadError = Boolean(enquiriesError || visitsError || listingsError || profilesError || slotsError);
  const titleById = new Map((listings ?? []).map((item) => [item.id, item.title]));
  const profileById = new Map((profiles ?? []).map((item) => [item.id, item]));
  const slotById = new Map((slots ?? []).map((item) => [item.id, item]));
  const listerById = new Map(listers.map((item) => [item.profile_id, item.business_name]));
  const contacts: InboxContact[] = (enquiries ?? []).flatMap((item) => item.kind === "visit" ? [] : [{
    ...item,
    kind: item.kind,
    listing_title: titleById.get(item.listing_id) ?? "Rental home",
    contact_name: profileById.get(item.tenant_id)?.full_name?.trim() || "Basera member",
    contact_phone: profileById.get(item.tenant_id)?.phone ?? null,
    lister_name: listerById.get(item.dealer_id) ?? "Your property profile",
  }]);
  const inboxVisits: InboxVisit[] = (visits ?? []).map((item) => ({
    ...item,
    starts_at: slotById.get(item.slot_id)?.starts_at ?? null,
    ends_at: slotById.get(item.slot_id)?.ends_at ?? null,
    listing_title: titleById.get(item.listing_id) ?? "Rental home",
    contact_name: profileById.get(item.tenant_id)?.full_name?.trim() || "Basera member",
    contact_phone: profileById.get(item.tenant_id)?.phone ?? null,
    lister_name: listerById.get(item.dealer_id) ?? "Your property profile",
  }));

  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell py-8 sm:py-10">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><Link className="text-sm font-semibold text-brand underline underline-offset-4" href="/dealer">Back to my listings</Link><p className="mt-5 text-xs font-bold uppercase tracking-[0.14em] text-brand">Lister workspace</p><h1 className="mt-2 flex items-center gap-3 text-3xl font-extrabold"><MessageSquareText aria-hidden="true" className="text-brand" size={28}/>Enquiries</h1><p className="mt-2 max-w-xl text-sm leading-6 text-muted">Calls, WhatsApp requests, and visit bookings for your homes in one place.</p></div><RealtimeRefresh label="Inbox is live" tables={["enquiries", "visits"]}/></div>
    <section className="mt-7 space-y-4">{loadError ? <RetryNotice href="/dealer/enquiries" message="Some requests could not be loaded. Refresh to see the latest enquiries and viewing times."/> : null}<DealerEnquiriesInbox contacts={contacts} hasLoadError={loadError} visits={inboxVisits}/></section>
  </div></main>;
}
