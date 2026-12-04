"use client";

import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { databaseErrorMessage, requestErrorMessage } from "@/lib/errors";

export function MarkListingRentedButton({ listingId, title }: { listingId: string; title: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function markRented() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { error: updateError } = await createClient().rpc("mark_listing_rented", { p_listing_id: listingId });
      if (updateError) {
        setError(databaseErrorMessage(updateError.code));
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError(requestErrorMessage());
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-brand-dark transition hover:bg-brand-light" onClick={() => { setError(""); setOpen(true); }} type="button">Mark rented</button>
    {error && !open ? <p aria-live="polite" className="mt-2 max-w-xs text-xs leading-5 text-danger" role="alert">{error}</p> : null}
    <dialog aria-labelledby={`rented-title-${listingId}`} className="w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-black/45" onClose={() => setOpen(false)} ref={dialogRef}>
      <div className="p-6"><div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-light text-brand"><CheckCircle2 aria-hidden="true" size={21} /></span><div><h2 className="text-lg font-bold" id={`rented-title-${listingId}`}>Mark this home as rented?</h2><p className="mt-2 text-sm leading-6 text-muted"><span className="font-semibold text-ink">{title}</span> will leave renter search and free its active listing slot.</p></div></div>{error ? <p aria-live="polite" className="mt-4 rounded-xl bg-red-50 p-3 text-sm leading-5 text-danger" role="alert">{error}</p> : null}<div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button className="min-h-11 rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-brand-dark" disabled={busy} onClick={() => setOpen(false)} type="button">Keep active</button><button className="min-h-11 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60" disabled={busy} onClick={markRented} type="button">{busy ? "Updating…" : "Yes, mark rented"}</button></div></div>
    </dialog>
  </>;
}
