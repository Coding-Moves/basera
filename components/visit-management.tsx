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
    const startsAt = new Date(String(form.get("starts_at")));
    const endsAt = new Date(String(form.get("ends_at")));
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
