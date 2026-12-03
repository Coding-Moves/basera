"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function ListingActions({ listingId, dealerId, initialSaved, initialPhone, nextPath, isOwnListing }: { listingId: string; dealerId: string; initialSaved: boolean; initialPhone: string; nextPath: string; isOwnListing: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [phone, setPhone] = useState(initialPhone);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function toggleSaved() {
    setBusy(true); setMessage("");
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) { router.push(`/login?next=${encodeURIComponent(nextPath)}`); setBusy(false); return; }
    const query = saved
      ? supabase.from("saved_listings").delete().eq("listing_id", listingId).eq("tenant_id", data.user.id)
      : supabase.from("saved_listings").insert({ listing_id: listingId, tenant_id: data.user.id });
    const { error } = await query;
    setBusy(false);
    if (error) return setMessage(error.message);
    setSaved(!saved); router.refresh();
  }

  async function requestContact(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage("");
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) { router.push(`/login?next=${encodeURIComponent(nextPath)}`); setBusy(false); return; }
    if (isOwnListing) { setBusy(false); return setMessage("You cannot contact or report your own listing."); }
    const { data: profile } = await supabase.from("profiles").select("phone").eq("id", data.user.id).maybeSingle();
    if (!profile) { setBusy(false); return setMessage("We could not load your account profile. Please refresh and try again."); }
    const sharedPhone = phone.trim();
    if (sharedPhone.length < 7) { setBusy(false); return setMessage("Enter a phone number with at least 7 characters so the owner can reach you."); }
    if (sharedPhone !== profile.phone) {
      const { error: profileError } = await supabase.from("profiles").update({ phone: sharedPhone }).eq("id", data.user.id);
      if (profileError) { setBusy(false); return setMessage(profileError.message); }
    }
    const { error } = await supabase.from("enquiries").insert({ listing_id: listingId, dealer_id: dealerId, tenant_id: data.user.id, kind: "call" });
    setBusy(false);
    if (error) return setMessage(error.message);
    setMessage("Your request was sent. The lister can call you using the number you shared.");
  }

  return <div className="space-y-4"><div className="flex flex-wrap gap-3"><button className="rounded-xl border border-brand px-5 py-3 font-bold text-brand-dark hover:bg-brand-light disabled:opacity-60" disabled={busy} onClick={toggleSaved} type="button">{saved ? "Saved ✓" : "Save home"}</button></div>{isOwnListing ? <p className="rounded-2xl bg-brand-light p-4 text-sm leading-6 text-brand-dark">This listing belongs to a profile you manage. You can save it, but you cannot enquire about or report it.</p> : <form className="max-w-xl rounded-2xl border border-line bg-white p-5" onSubmit={requestContact}><label className="block text-sm font-semibold">Phone for the owner to call<input autoComplete="tel" className="form-input mt-2" maxLength={32} minLength={7} onChange={(event) => setPhone(event.target.value)} pattern="[+0-9() -]{7,32}" placeholder="+92 300 1234567" required type="tel" value={phone}/></label><p className="mt-3 text-xs leading-5 text-muted">Your number is shared with this home’s lister only when you send this request.</p><button className="mt-4 rounded-xl bg-brand px-5 py-3 font-bold text-white disabled:opacity-60" disabled={busy} type="submit">{busy ? "Sending…" : "Ask lister to call me"}</button></form>}{message ? <p aria-live="polite" className="text-sm leading-6 text-muted">{message}</p> : null}{!isOwnListing ? <Link className="inline-flex text-sm font-semibold text-muted underline underline-offset-4" href={`/p/${listingId}#report`}>Report this listing</Link> : null}</div>;
}

export function ReportListingForm({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) { router.push(`/login?next=${encodeURIComponent(`/p/${listingId}#report`)}`); setBusy(false); return; }
    const { error } = await supabase.from("reports").insert({ listing_id: listingId, reporter_id: data.user.id, reason: String(form.get("reason")) as "already_rented" | "photos_mismatch" | "wrong_price" | "fake_dealer" | "other", note: String(form.get("note") ?? "").trim() || null });
    setBusy(false);
    if (error) return setMessage(error.message);
    formElement.reset(); setMessage("Thanks. Your report was sent for review.");
  }

  return <form id="report" className="mt-8 max-w-xl rounded-2xl border border-line bg-white p-5" onSubmit={submit}><h2 className="font-bold">Report a problem</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><select aria-label="Reason" className="form-input" name="reason"><option value="already_rented">Already rented</option><option value="photos_mismatch">Photos do not match</option><option value="wrong_price">Wrong price</option><option value="fake_dealer">Fake lister profile</option><option value="other">Other</option></select><input className="form-input" maxLength={1500} name="note" placeholder="Add details (optional)" /></div>{message ? <p aria-live="polite" className="mt-3 text-sm text-muted">{message}</p> : null}<button className="mt-4 rounded-xl border border-line px-4 py-2 text-sm font-bold disabled:opacity-60" disabled={busy}>{busy ? "Sending…" : "Send report"}</button></form>;
}
