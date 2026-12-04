"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { databaseErrorMessage, requestErrorMessage } from "@/lib/errors";

export function VisitSlotForm({ dealerId, listerName }: { dealerId: string; listerName?: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const startsAt = new Date(`${String(form.get("starts_at"))}:00+05:00`);
    const endsAt = new Date(`${String(form.get("ends_at"))}:00+05:00`);
    try {
      if (!(startsAt > new Date()) || !(endsAt > startsAt)) {
        setMessage("Choose a future start time and an end time after it.");
        return;
      }
      const { error } = await createClient().from("visit_slots").insert({ dealer_id: dealerId, starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString() });
      if (error) {
        setMessage(databaseErrorMessage(error.code));
        return;
      }
      formElement.reset(); setMessage("Visit time added."); router.refresh();
    } catch {
      setMessage(requestErrorMessage());
    } finally {
      setBusy(false);
    }
  }
  return <form className="rounded-2xl border border-line bg-white p-5" onSubmit={submit}><h2 className="font-bold">Add viewing times</h2>{listerName ? <p className="mt-1 text-sm text-muted">For {listerName}</p> : null}<div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-muted">Starts<input className="form-input mt-1" name="starts_at" required type="datetime-local"/></label><label className="text-xs font-semibold text-muted">Ends<input className="form-input mt-1" name="ends_at" required type="datetime-local"/></label></div>{message ? <p className="mt-3 text-sm text-muted" role="status">{message}</p> : null}<button className="mt-4 rounded-xl border border-line px-4 py-2 text-sm font-bold disabled:opacity-60" disabled={busy}>{busy ? "Saving…" : "Add time"}</button></form>;
}

export function VisitResponseButton({ visitId, status }: { visitId: string; status: "confirmed" | "declined" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function respond() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const { error: rpcError } = await createClient().rpc("respond_to_visit", { p_visit_id: visitId, p_status: status });
      if (rpcError) {
        setError(databaseErrorMessage(rpcError.code));
        return;
      }
      router.refresh();
    } catch {
      setError(requestErrorMessage());
    } finally {
      setBusy(false);
    }
  }
  return <span><button className="rounded-lg border border-line px-3 py-1.5 text-xs font-bold hover:bg-brand-light disabled:opacity-60" disabled={busy} onClick={respond} type="button">{busy ? "Saving…" : status === "confirmed" ? "Confirm" : "Decline"}</button>{error ? <span className="ml-2 text-xs text-danger" role="alert">{error}</span> : null}</span>;
}

export function VisitSlotDeleteButton({ slotId, dealerId }: { slotId: string; dealerId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function removeSlot() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = await createClient().from("visit_slots")
        .delete()
        .eq("id", slotId)
        .eq("dealer_id", dealerId)
        .eq("is_booked", false)
        .select("id")
        .maybeSingle();
      if (error) {
        setMessage(databaseErrorMessage(error.code));
        return;
      }
      if (!data) {
        setMessage("This time has been taken or removed. Refresh the schedule to see its latest status.");
        router.refresh();
        return;
      }
      setConfirming(false);
      router.refresh();
    } catch {
      setMessage(requestErrorMessage());
    } finally {
      setBusy(false);
    }
  }

  return <span className="inline-flex flex-wrap items-center gap-2">{confirming ? <><span className="text-xs font-semibold text-muted">Remove this time?</span><button className="min-h-10 rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-muted hover:bg-page" disabled={busy} onClick={() => { setConfirming(false); setMessage(""); }} type="button">Keep</button><button className="min-h-10 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-50 disabled:opacity-60" disabled={busy} onClick={removeSlot} type="button">{busy ? "Removing…" : "Remove"}</button></> : <button className="min-h-10 rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-muted transition hover:border-rose-200 hover:text-rose-800" onClick={() => setConfirming(true)} type="button">Remove time</button>}{message ? <span className="text-xs text-danger" role="status">{message}</span> : null}</span>;
}
