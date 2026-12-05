"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, Clock3, MapPin, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { databaseErrorMessage, requestErrorMessage } from "@/lib/errors";

type Slot = { id: string; starts_at: string; ends_at: string; is_booked: boolean };

function dayKey(value: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function formatDate(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", ...options }).format(new Date(value));
}

export function VisitBooker({ listingId, slots }: { listingId: string; slots: Slot[] }) {
  const router = useRouter();
  const [selectedDay, setSelectedDay] = useState(() => {
    const firstAvailable = slots.find((slot) => !slot.is_booked) ?? slots[0];
    return firstAvailable ? dayKey(firstAvailable.starts_at) : "";
  });
  const [slotId, setSlotId] = useState(() => slots.find((slot) => !slot.is_booked)?.id ?? "");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recentlyBooked, setRecentlyBooked] = useState<Set<string>>(() => new Set());
  const reviewButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const busyRef = useRef(false);
  busyRef.current = busy;

  useEffect(() => setRecentlyBooked(new Set()), [slots]);

  function isBooked(slot: Slot) {
    return slot.is_booked || recentlyBooked.has(slot.id);
  }

  function selectNextAvailable(excludedSlotId: string) {
    const next = slots.find((slot) => slot.id !== excludedSlotId && !isBooked(slot) && dayKey(slot.starts_at) === selectedDay)
      ?? slots.find((slot) => slot.id !== excludedSlotId && !isBooked(slot));
    if (next) setSelectedDay(dayKey(next.starts_at));
    setSlotId(next?.id ?? "");
  }

  const days = useMemo(() => {
    const grouped = new Map<string, Slot[]>();
    for (const slot of slots) {
      const key = dayKey(slot.starts_at);
      grouped.set(key, [...(grouped.get(key) ?? []), slot]);
    }
    return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [slots]);
  const currentDay = days.find(([key]) => key === selectedDay) ?? days[0];
  const selectedSlot = slots.find((slot) => slot.id === slotId && !isBooked(slot));

  useEffect(() => {
    if (!confirmOpen) return;
    const reviewButton = reviewButtonRef.current;
    confirmButtonRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busyRef.current) {
        setConfirmOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (reviewButton?.isConnected) reviewButton.focus();
    };
  }, [confirmOpen]);

  function selectDay(day: string, daySlots: Slot[]) {
    setSelectedDay(day);
    setSlotId(daySlots.find((slot) => !isBooked(slot))?.id ?? "");
    setMessage("");
    setDialogError("");
  }

  async function book() {
    if (busy || !selectedSlot) return;
    setBusy(true);
    setMessage("");
    setDialogError("");
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.getUser();
      if (authError) {
        setDialogError(requestErrorMessage());
        return;
      }
      if (!data.user) {
        setConfirmOpen(false);
        router.push(`/login?next=${encodeURIComponent(`/p/${listingId}`)}`);
        return;
      }
      const { error } = await supabase.rpc("book_visit", {
        p_slot_id: selectedSlot.id,
        p_listing_id: listingId,
        p_note: note.trim() || undefined,
      });
      if (error) {
        if (error.code === "23505") {
          setRecentlyBooked((current) => new Set(current).add(selectedSlot.id));
          selectNextAvailable(selectedSlot.id);
          setConfirmOpen(false);
          setMessage("That time was just taken. Choose another available time.");
          router.refresh();
          return;
        }
        if (error.code === "42501") {
          setDialogError("You cannot request a viewing for a home you manage. Choose another home.");
          return;
        }
        if (error.code === "23514") {
          setDialogError("This home or viewing time has changed. Close this window and refresh the page before trying again.");
          return;
        }
        setDialogError(databaseErrorMessage(error.code));
        return;
      }
      setRecentlyBooked((current) => new Set(current).add(selectedSlot.id));
      selectNextAvailable(selectedSlot.id);
      setConfirmOpen(false);
      setMessage("Your visit request is sent. You can follow its status in My visits.");
      router.refresh();
    } catch {
      setDialogError(requestErrorMessage());
    } finally {
      setBusy(false);
    }
  }

  if (!slots.length) return <div className="rounded-2xl border border-line bg-white p-5"><h2 className="text-lg font-bold">Plan a visit</h2><p className="mt-3 text-sm leading-6 text-muted">There are no viewing times available right now. Please check again later.</p></div>;

  return <>
    <div className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-light text-brand-dark"><CalendarDays aria-hidden="true" size={19} /></span><div><h2 className="text-lg font-bold">Choose a time to visit</h2><p className="mt-1 text-sm leading-6 text-muted">Pick an available time. The owner will confirm your request.</p></div></div>
      <div aria-label="Viewing days" className="mt-5 flex gap-2 overflow-x-auto pb-1" role="group">
        {days.map(([day, daySlots]) => {
          const isSelected = day === (currentDay?.[0] ?? selectedDay);
          const hasOpenTime = daySlots.some((slot) => !isBooked(slot));
          return <button aria-pressed={isSelected} className={`min-w-[88px] rounded-xl border px-3 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${isSelected ? "border-brand bg-brand-light text-brand-dark" : "border-line bg-white text-ink hover:border-brand/50"}`} key={day} onClick={() => selectDay(day, daySlots)} type="button">
            <span className="block text-xs font-semibold text-muted">{formatDate(daySlots[0].starts_at, { weekday: "short" })}</span>
            <span className="mt-0.5 block text-sm font-bold">{formatDate(daySlots[0].starts_at, { month: "short", day: "numeric" })}</span>
            <span className="mt-1 block text-[11px]">{hasOpenTime ? `${daySlots.filter((slot) => !isBooked(slot)).length} open` : "Full"}</span>
          </button>;
        })}
      </div>

      {currentDay ? <fieldset className="mt-5"><legend className="text-sm font-bold">Available times</legend><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {currentDay[1].map((slot) => {
          const booked = isBooked(slot);
          const selected = slot.id === slotId && !booked;
          return <button aria-pressed={selected} className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${booked ? "cursor-not-allowed border-line bg-slate-50 text-muted/70" : selected ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand/50 hover:bg-brand-light"}`} disabled={booked} key={slot.id} onClick={() => { setSlotId(slot.id); setMessage(""); }} type="button">
            {booked ? <X aria-hidden="true" size={15} /> : <Clock3 aria-hidden="true" size={15} />}
            <span>{booked ? `${formatDate(slot.starts_at, { hour: "numeric", minute: "2-digit" })} · Taken` : formatDate(slot.starts_at, { hour: "numeric", minute: "2-digit" })}</span>
          </button>;
        })}
      </div>{!currentDay[1].some((slot) => !slot.is_booked) ? <p className="mt-3 text-sm text-muted">All times on this day are booked. Choose another day.</p> : null}</fieldset> : null}

      <label className="mt-5 block text-sm font-semibold">Note for the owner <span className="font-normal text-muted">(optional)</span><textarea className="form-input mt-2 min-h-20" maxLength={1000} onChange={(event) => setNote(event.target.value)} placeholder="Share anything the owner should know before the visit." value={note} /></label>
      <button className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50" disabled={!selectedSlot || busy} onClick={() => { setMessage(""); setDialogError(""); setConfirmOpen(true); }} ref={reviewButtonRef} type="button"><MapPin aria-hidden="true" size={17} />Review visit request</button>
      {message ? <p className="mt-3 rounded-xl bg-brand-light p-3 text-sm leading-6 text-brand-dark" role="status">{message}</p> : null}
    </div>

    {confirmOpen && selectedSlot ? <div className="fixed inset-0 z-[120] grid place-items-center bg-ink/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setConfirmOpen(false); }}>
      <section aria-describedby="visit-confirm-description" aria-labelledby="visit-confirm-title" aria-modal="true" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" ref={dialogRef} role="dialog" tabIndex={-1}>
        <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Review request</p><h3 className="mt-2 text-xl font-extrabold" id="visit-confirm-title">Request this viewing?</h3></div><button aria-label="Close confirmation" className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-muted hover:bg-page" disabled={busy} onClick={() => setConfirmOpen(false)} type="button"><X aria-hidden="true" size={18} /></button></div>
        <div className="mt-5 rounded-2xl bg-page p-4"><p className="font-semibold">{formatDate(selectedSlot.starts_at, { weekday: "long", month: "long", day: "numeric" })}</p><p className="mt-1 text-sm text-muted">{formatDate(selectedSlot.starts_at, { hour: "numeric", minute: "2-digit" })} – {formatDate(selectedSlot.ends_at, { hour: "numeric", minute: "2-digit" })} · Multan time</p>{note.trim() ? <p className="mt-3 border-t border-line pt-3 text-sm leading-6 text-muted">“{note.trim()}”</p> : null}</div>
        <p className="mt-4 text-sm leading-6 text-muted" id="visit-confirm-description">The owner will review your request. You can follow the response from My visits.</p>
        {dialogError ? <p aria-live="assertive" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{dialogError}</p> : null}
        <div className="mt-6 grid grid-cols-2 gap-3"><button className="min-h-12 rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-brand-dark hover:bg-page" disabled={busy} onClick={() => setConfirmOpen(false)} type="button">Keep editing</button><button className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60" disabled={busy} onClick={book} ref={confirmButtonRef} type="button">{busy ? "Sending…" : <><Check aria-hidden="true" size={17} />Send request</>}</button></div>
      </section>
    </div> : null}
  </>;
}
