"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, MessageCircle, Phone, Smartphone } from "lucide-react";
import { VisitResponseButton } from "@/components/visit-management";
import { createClient } from "@/lib/supabase/client";
import { databaseErrorMessage, requestErrorMessage } from "@/lib/errors";

export type InboxVisit = {
  id: string;
  listing_id: string;
  dealer_id: string;
  tenant_id: string;
  slot_id: string;
  status: string;
  note: string | null;
  created_at: string;
  starts_at: string | null;
  ends_at: string | null;
  listing_title: string;
  contact_name: string;
  contact_phone: string | null;
  lister_name: string;
};

export type InboxContact = {
  id: string;
  listing_id: string;
  dealer_id: string;
  tenant_id: string;
  kind: "call" | "whatsapp";
  state: "new" | "handled";
  created_at: string;
  listing_title: string;
  contact_name: string;
  contact_phone: string | null;
  lister_name: string;
};

type Filter = "all" | "visits" | "calls" | "whatsapp";

function formatDate(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", ...options }).format(new Date(value));
}

function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `92${digits.slice(1)}`;
  return digits;
}

function ContactEnquiryCard({ enquiry }: { enquiry: InboxContact }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [handled, setHandled] = useState(false);
  const isHandled = handled || enquiry.state === "handled";

  async function markHandled() {
    if (busy || isHandled) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await createClient().rpc("mark_enquiry_handled", { p_enquiry_id: enquiry.id });
      if (error) {
        setMessage(databaseErrorMessage(error.code));
        return;
      }
      setHandled(true);
      router.refresh();
    } catch {
      setMessage(requestErrorMessage());
    } finally {
      setBusy(false);
    }
  }

  const isWhatsapp = enquiry.kind === "whatsapp";
  const whatsappHref = enquiry.contact_phone ? `https://wa.me/${whatsappNumber(enquiry.contact_phone)}` : null;
  return <article className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-light text-brand-dark">{isWhatsapp ? <MessageCircle aria-hidden="true" size={18}/> : <Phone aria-hidden="true" size={18}/>}</span><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.12em] text-brand">{isWhatsapp ? "WhatsApp request" : "Call request"}</p><h3 className="mt-1 break-words font-bold">{enquiry.listing_title}</h3><p className="mt-1 text-sm text-muted">{enquiry.contact_name} · {enquiry.lister_name}</p><p className="mt-1 text-xs text-muted">{formatDate(enquiry.created_at, { dateStyle: "medium", timeStyle: "short" })}</p></div></div><span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${isHandled ? "bg-page text-muted" : "bg-emerald-50 text-emerald-800"}`}>{isHandled ? "Handled" : "New"}</span></div>
    <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">{enquiry.contact_phone ? <a className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-bold text-brand-dark hover:bg-brand-light" href={isWhatsapp && whatsappHref ? whatsappHref : `tel:${enquiry.contact_phone}`} rel={isWhatsapp ? "noopener noreferrer" : undefined} target={isWhatsapp ? "_blank" : undefined}>{isWhatsapp ? <MessageCircle aria-hidden="true" size={16}/> : <Phone aria-hidden="true" size={16}/>}Contact renter</a> : <span className="inline-flex min-h-11 items-center text-sm text-muted">No phone number shared</span>}{!isHandled ? <button className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60" disabled={busy} onClick={markHandled} type="button">{busy ? "Saving…" : <><Check aria-hidden="true" size={16}/>Mark handled</>}</button> : null}</div>{message ? <p className="mt-3 text-sm text-danger" role="alert">{message}</p> : null}
  </article>;
}

function VisitCard({ visit }: { visit: InboxVisit }) {
  return <article className="rounded-2xl border border-line bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-light text-brand-dark"><CalendarDays aria-hidden="true" size={18}/></span><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.12em] text-brand">Viewing request</p><h3 className="mt-1 break-words font-bold">{visit.listing_title}</h3><p className="mt-1 text-sm text-muted">{visit.contact_name} · {visit.lister_name}</p><p className="mt-1 text-sm font-semibold">{visit.starts_at ? `${formatDate(visit.starts_at, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} · Multan time` : "Viewing time unavailable"}</p>{visit.note ? <p className="mt-2 text-sm leading-6 text-muted">“{visit.note}”</p> : null}<p className="mt-2 text-xs text-muted">Requested {formatDate(visit.created_at, { dateStyle: "medium", timeStyle: "short" })}</p></div></div><span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${visit.status === "pending" ? "bg-amber-50 text-amber-900" : "bg-page text-muted"}`}>{visit.status}</span></div>
    {visit.contact_phone ? <a className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-bold text-brand-dark hover:bg-brand-light" href={`tel:${visit.contact_phone}`}><Smartphone aria-hidden="true" size={16}/>Call renter</a> : null}
    {visit.status === "pending" ? <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4"><VisitResponseButton visitId={visit.id} status="confirmed"/><VisitResponseButton visitId={visit.id} status="declined"/></div> : null}
  </article>;
}

export function DealerEnquiriesInbox({ visits, contacts, hasLoadError = false }: { visits: InboxVisit[]; contacts: InboxContact[]; hasLoadError?: boolean }) {
  const [filter, setFilter] = useState<Filter>("all");
  const counts: Record<Filter, number> = {
    all: visits.length + contacts.length,
    visits: visits.length,
    calls: contacts.filter((item) => item.kind === "call").length,
    whatsapp: contacts.filter((item) => item.kind === "whatsapp").length,
  };
  const tabs: { id: Filter; label: string }[] = [
    { id: "all", label: "All" }, { id: "visits", label: "Visits" }, { id: "calls", label: "Calls" }, { id: "whatsapp", label: "WhatsApp" },
  ];
  const showVisits = filter === "all" || filter === "visits";
  const shownContacts = filter === "calls" ? contacts.filter((item) => item.kind === "call") : filter === "whatsapp" ? contacts.filter((item) => item.kind === "whatsapp") : filter === "all" ? contacts : [];
  const contactCards = shownContacts.map((item) => ({ kind: "contact" as const, createdAt: item.created_at, item }));
  const visitCards = showVisits ? visits.map((item) => ({ kind: "visit" as const, createdAt: item.created_at, item })) : [];
  const cards = [...contactCards, ...visitCards].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return <>
    <div aria-label="Filter requests" className="flex flex-wrap gap-2" role="group">{tabs.map((tab) => <button aria-pressed={filter === tab.id} className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition ${filter === tab.id ? "border-brand bg-brand text-white" : "border-line bg-white text-brand-dark hover:bg-brand-light"}`} key={tab.id} onClick={() => setFilter(tab.id)} type="button">{tab.label}<span className={`rounded-full px-2 py-0.5 text-xs ${filter === tab.id ? "bg-white/20" : "bg-page"}`}>{counts[tab.id]}</span></button>)}</div>
    {cards.length ? <div className="mt-5 grid gap-3 lg:grid-cols-2">{cards.map((card) => card.kind === "visit" ? <VisitCard key={`visit-${card.item.id}`} visit={card.item}/> : <ContactEnquiryCard key={`enquiry-${card.item.id}`} enquiry={card.item}/>)}</div> : <div className="mt-5 rounded-2xl border border-dashed border-line bg-white/70 p-8 text-center"><p className="font-semibold">{hasLoadError ? "Your inbox could not be loaded" : "Nothing in this inbox yet"}</p><p className="mt-1 text-sm text-muted">{hasLoadError ? "Try refreshing the page. Your requests have not been changed." : "New calls, WhatsApp requests, and viewing requests will appear here."}</p></div>}
  </>;
}
