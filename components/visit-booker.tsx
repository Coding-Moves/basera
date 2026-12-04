"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { databaseErrorMessage, requestErrorMessage } from "@/lib/errors";

type Slot = { id: string; starts_at: string; ends_at: string };

export function VisitBooker({ listingId, slots }: { listingId: string; slots: Slot[] }) {
  const router = useRouter();
  const [slotId, setSlotId] = useState(slots[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function book() {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.getUser();
      if (authError) {
        setMessage(requestErrorMessage());
        return;
      }
      if (!data.user) {
        router.push(`/login?next=${encodeURIComponent(`/p/${listingId}`)}`);
        return;
      }
      const { error } = await supabase.rpc("book_visit", { p_slot_id: slotId, p_listing_id: listingId, p_note: note.trim() || undefined });
      if (error) {
        setMessage(databaseErrorMessage(error.code));
        return;
      }
      setMessage("Visit requested. You can track the response from your dashboard."); router.refresh();
    } catch {
      setMessage(requestErrorMessage());
    } finally {
      setBusy(false);
    }
  }

  if (!slots.length) return <p className="rounded-2xl bg-white p-4 text-sm leading-6 text-muted">No visit times are available right now. Ask the owner to contact you or check back later.</p>;
  return <div className="rounded-2xl border border-line bg-white p-5"><h2 className="text-lg font-bold">Plan a visit</h2><label className="mt-4 block text-sm font-semibold">Available time<select className="form-input mt-2" onChange={(event) => setSlotId(event.target.value)} value={slotId}>{slots.map((slot) => <option key={slot.id} value={slot.id}>{new Date(slot.starts_at).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</option>)}</select></label><label className="mt-4 block text-sm font-semibold">Note for the owner <span className="font-normal text-muted">(optional)</span><textarea className="form-input mt-2 min-h-20" maxLength={1000} onChange={(event) => setNote(event.target.value)} value={note} /></label><button className="mt-4 rounded-xl bg-brand px-4 py-2.5 font-bold text-white disabled:opacity-60" disabled={busy} onClick={book} type="button">{busy ? "Requesting…" : "Request visit"}</button>{message ? <p aria-live="polite" className="mt-3 text-sm leading-6 text-muted">{message}</p> : null}</div>;
}
