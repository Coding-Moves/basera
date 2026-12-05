"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reportListingProblem, requestListingContact } from "@/app/actions/listings";
import { SaveListingButton } from "@/components/save-listing-button";
import { InternationalPhoneField } from "@/components/international-phone-field";
import { FormSelect } from "@/components/form-select";
import { createClient } from "@/lib/supabase/client";

const reportReasons = [
  { value: "already_rented", label: "Already rented" },
  { value: "photos_mismatch", label: "Photos do not match" },
  { value: "wrong_price", label: "Wrong price" },
  { value: "fake_dealer", label: "Fake owner/dealer" },
  { value: "other", label: "Other" },
] as const;
type ReportReason = (typeof reportReasons)[number]["value"];

export function ListingActions({ listingId, listingTitle, initialPhone, initialSaved, nextPath, isOwnListing }: { listingId: string; listingTitle: string; initialPhone: string; initialSaved: boolean; nextPath: string; isOwnListing: boolean }) {
  const router = useRouter();
  const [phone, setPhone] = useState<string | null>(initialPhone || null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function requestContact(kind: "call" | "whatsapp") {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) {
        router.push(`/login?next=${encodeURIComponent(nextPath)}`);
        return;
      }
      if (isOwnListing) {
        setMessage("You cannot contact yourself about a listing you manage.");
        return;
      }

      const phoneInput = document.getElementById("listing-contact-phone-number") as HTMLInputElement | null;
      if (!phoneInput?.reportValidity() || !phone) {
        setMessage("Enter a valid phone number so the owner knows who is contacting them.");
        return;
      }

      const result = await requestListingContact(listingId, kind, phone);
      if (result.error || !result.phone) {
        setMessage(result.error ?? "This owner has not added a contact number yet.");
        return;
      }

      const digits = result.phone.replace(/[^0-9]/g, "");
      if (kind === "call") {
        window.location.href = `tel:${digits}`;
        return;
      }
      const whatsappNumber = digits.startsWith("0") ? `92${digits.slice(1)}` : digits;
      const text = `Assalamu alaikum, I’m interested in ${listingTitle}. Is it still available?`;
      window.location.assign(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`);
    } catch {
      setMessage("We could not contact this owner. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-4">
    <SaveListingButton initialSaved={initialSaved} listingId={listingId} nextPath={nextPath} placement="inline" />
    {isOwnListing ? <p className="rounded-2xl bg-brand-light p-4 text-sm leading-6 text-brand-dark">You can save this home, but cannot contact or report a listing you manage.</p> : <>
      <div className="max-w-xl rounded-2xl border border-line bg-white p-5">
        <InternationalPhoneField helperText="The owner will see this number with your contact request." id="listing-contact-phone" label="Your phone number" onValueChange={setPhone} required value={initialPhone} />
        <div className="mt-4 grid gap-2 sm:grid-cols-2"><button className="min-h-12 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white disabled:opacity-60" disabled={busy} onClick={() => void requestContact("call")} type="button">{busy ? "Connecting…" : "Call owner"}</button><button className="min-h-12 rounded-xl border border-brand px-4 py-3 text-sm font-bold text-brand-dark hover:bg-brand-light disabled:opacity-60" disabled={busy} onClick={() => void requestContact("whatsapp")} type="button">{busy ? "Preparing…" : "WhatsApp owner"}</button></div>
        <p className="mt-3 text-xs leading-5 text-muted">Basera logs the request so the owner can see which home you contacted them about.</p>
        {message ? <p aria-live="polite" className="mt-3 text-sm leading-6 text-muted" role="status">{message}</p> : null}
      </div>
    </>}
  </div>;
}

export function ReportListingForm({ listingId, isOwnListing = false }: { listingId: string; isOwnListing?: boolean }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState<ReportReason>(reportReasons[0].value);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const result = await reportListingProblem(listingId, String(form.get("reason")) as "already_rented" | "photos_mismatch" | "wrong_price" | "fake_dealer" | "other", String(form.get("note") ?? ""));
      if (result.loginRequired) {
        router.push(`/login?next=${encodeURIComponent(`/p/${listingId}#report`)}`);
        return;
      }
      if (result.error) return setMessage(result.error);
      formElement.reset();
      setReason(reportReasons[0].value);
      dialogRef.current?.close();
      setMessage("Thanks. Your report was sent for review.");
    } catch {
      setMessage("We could not send your report. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (isOwnListing) return null;

  return <div className="mt-5">
    <button className="inline-flex min-h-11 items-center text-sm font-semibold text-muted underline underline-offset-4 hover:text-brand-dark" onClick={() => dialogRef.current?.showModal()} type="button">Report a problem</button>
    {message ? <p aria-live="polite" className="mt-2 text-sm leading-6 text-muted" role="status">{message}</p> : null}
    <dialog aria-labelledby={`report-title-${listingId}`} className="w-[calc(100%-1rem)] max-w-lg rounded-t-3xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-black/45 sm:rounded-3xl" onClose={() => setBusy(false)} ref={dialogRef}>
      <form className="p-5 sm:p-6" onSubmit={submit}><div className="flex items-start justify-between gap-4"><div><h2 className="text-lg font-bold" id={`report-title-${listingId}`}>Report this home</h2><p className="mt-1 text-sm leading-6 text-muted">Tell our team what needs a closer look.</p></div><button aria-label="Close report form" className="grid size-11 shrink-0 place-items-center rounded-full border border-line text-muted hover:bg-brand-light" onClick={() => dialogRef.current?.close()} type="button">×</button></div><FormSelect className="mt-5" id={`report-reason-${listingId}`} label="What is the problem?" name="reason" onChange={(value) => setReason(value as ReportReason)} options={[...reportReasons]} value={reason} /><label className="mt-4 block text-sm font-semibold">Details <span className="font-normal text-muted">(optional)</span><textarea className="form-input mt-2 min-h-24" maxLength={1500} name="note" placeholder="Add a few details to help us review." /></label><div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button className="min-h-11 rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-brand-dark" onClick={() => dialogRef.current?.close()} type="button">Cancel</button><button className="min-h-11 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60" disabled={busy}>{busy ? "Sending…" : "Send report"}</button></div></form>
    </dialog>
  </div>;
}
