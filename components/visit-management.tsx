"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { databaseErrorMessage, requestErrorMessage } from "@/lib/errors";

export function VisitSlotForm({ dealerId, listerName }: { dealerId: string; listerName?: string }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setFeedback(null);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const startsValue = String(form.get("starts_at") ?? "");
    const endsValue = String(form.get("ends_at") ?? "");
    try {
      if (!startsValue || !endsValue) {
        setFeedback({ type: "error", text: "Choose both a start time and an end time." });
        return;
      }
      const startsAt = new Date(`${startsValue}:00+05:00`);
      const endsAt = new Date(`${endsValue}:00+05:00`);
      if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || !(startsAt > new Date()) || !(endsAt > startsAt)) {
        setFeedback({ type: "error", text: "Choose a future start time and an end time after it." });
        return;
      }
      const { error } = await createClient().from("visit_slots").insert({ dealer_id: dealerId, starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString() });
      if (error) {
        setFeedback({ type: "error", text: error.code === "23505" ? "You already added this exact viewing time. Choose a different time." : databaseErrorMessage(error.code) });
        return;
      }
      formElement.reset(); setFeedback({ type: "success", text: "Viewing time added." }); router.refresh();
    } catch {
      setFeedback({ type: "error", text: requestErrorMessage() });
    } finally {
      setBusy(false);
    }
  }
  return <form className="rounded-2xl border border-line bg-white p-5" onSubmit={submit}><h2 className="font-bold">Add viewing times</h2>{listerName ? <p className="mt-1 text-sm text-muted">For {listerName}</p> : null}<p className="mt-2 text-xs leading-5 text-muted">Times are shown to renters in Multan time (UTC+05:00).</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-muted">Starts<input aria-describedby={`slot-start-help-${dealerId}`} className="form-input mt-1" name="starts_at" required type="datetime-local"/></label><label className="text-xs font-semibold text-muted">Ends<input className="form-input mt-1" name="ends_at" required type="datetime-local"/></label></div><p className="sr-only" id={`slot-start-help-${dealerId}`}>Choose a future start time. The end time must be later.</p>{feedback ? <p aria-live={feedback.type === "error" ? "assertive" : "polite"} className={`mt-3 rounded-xl p-3 text-sm leading-6 ${feedback.type === "error" ? "border border-red-200 bg-red-50 text-danger" : "bg-brand-light text-brand-dark"}`} role={feedback.type === "error" ? "alert" : "status"}>{feedback.text}</p> : null}<button className="mt-4 min-h-11 rounded-xl border border-line px-4 py-2 text-sm font-bold disabled:cursor-wait disabled:opacity-60" disabled={busy}>{busy ? "Saving…" : "Add time"}</button></form>;
}

export function VisitResponseButton({ visitId, status }: { visitId: string; status: "confirmed" | "declined" }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirming && !dialog.open) dialog.showModal();
    if (!confirming && dialog.open) dialog.close();
  }, [confirming]);

  async function respond() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const { error: rpcError } = await createClient().rpc("respond_to_visit", { p_visit_id: visitId, p_status: status });
      if (rpcError) {
        setError(rpcError.code === "42501"
          ? "This request has changed since you opened it. Refresh the page to see its current status."
          : databaseErrorMessage(rpcError.code));
        return;
      }
      setConfirming(false);
      router.refresh();
    } catch {
      setError(requestErrorMessage());
    } finally {
      setBusy(false);
    }
  }
  const actionLabel = status === "confirmed" ? "Confirm visit" : "Decline visit";
  return <>
    <button className={`min-h-10 rounded-lg border px-3 py-1.5 text-xs font-bold hover:bg-brand-light disabled:opacity-60 ${status === "declined" ? "border-line text-muted" : "border-brand/30 text-brand-dark"}`} disabled={busy} onClick={() => { setError(""); setConfirming(true); }} type="button">{actionLabel}</button>
    {error && !confirming ? <span className="ml-2 text-xs text-danger" role="alert">{error}</span> : null}
    <dialog aria-describedby={`visit-response-description-${visitId}-${status}`} aria-labelledby={`visit-response-title-${visitId}-${status}`} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/50" onCancel={(event) => { event.preventDefault(); if (!busy) setConfirming(false); }} ref={dialogRef}>
      <div className="p-6"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Visit request</p><h2 className="mt-2 text-xl font-extrabold" id={`visit-response-title-${visitId}-${status}`}>{status === "confirmed" ? "Confirm this visit?" : "Decline this visit?"}</h2><p className="mt-3 text-sm leading-6 text-muted" id={`visit-response-description-${visitId}-${status}`}>{status === "confirmed" ? "The renter will see that you can meet at this time." : "The renter will be notified, and this viewing time will become available again."}</p>{error ? <p aria-live="assertive" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}<div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button autoFocus className="min-h-11 rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-brand-dark hover:bg-page" disabled={busy} onClick={() => setConfirming(false)} type="button">Go back</button><button className={`min-h-11 rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 ${status === "declined" ? "bg-rose-700 hover:bg-rose-800" : "bg-brand hover:bg-brand-dark"}`} disabled={busy} onClick={respond} type="button">{busy ? "Saving…" : status === "confirmed" ? "Yes, confirm" : "Yes, decline"}</button></div></div>
    </dialog>
  </>;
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

  return <span className="inline-flex flex-wrap items-center gap-2">{confirming ? <><span className="text-xs font-semibold text-muted">Remove this time?</span><button className="min-h-10 rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-muted hover:bg-page" disabled={busy} onClick={() => { setConfirming(false); setMessage(""); }} type="button">Keep</button><button className="min-h-10 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-50 disabled:opacity-60" disabled={busy} onClick={removeSlot} type="button">{busy ? "Removing…" : "Remove"}</button></> : <button className="min-h-10 rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-muted transition hover:border-rose-200 hover:text-rose-800" onClick={() => setConfirming(true)} type="button">Remove time</button>}{message ? <span className="text-xs text-danger" role="alert">{message}</span> : null}</span>;
}
