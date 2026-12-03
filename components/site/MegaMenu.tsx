"use client";

import Link from "next/link";
import { BadgeCheck, Building2, CalendarCheck2, Camera, ChevronDown, CircleDollarSign, DoorOpen, House, KeyRound, MapPin, ShieldCheck, UserRound, Wallet, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type MegaMenuEntry = { title: string; description: string; href: string; icon: string };
export type MegaMenuGroup = { title: string; entries: MegaMenuEntry[] };

const iconByName: Record<string, LucideIcon> = {
  home: House,
  room: DoorOpen,
  hostel: Building2,
  price: CircleDollarSign,
  area: MapPin,
  camera: Camera,
  visit: CalendarCheck2,
  owner: UserRound,
  shield: ShieldCheck,
  package: Wallet,
  post: KeyRound,
  verified: BadgeCheck,
};

export function MegaMenu({ label, groups }: { label: string; groups: MegaMenuGroup[] }) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", onOutsidePointer);
    return () => document.removeEventListener("pointerdown", onOutsidePointer);
  }, [open]);

  useEffect(() => () => {
    if (openTimer.current !== null) window.clearTimeout(openTimer.current);
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
  }, []);

  function cancelTimers() {
    if (openTimer.current !== null) window.clearTimeout(openTimer.current);
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
  }

  function openAfterDelay() {
    cancelTimers();
    openTimer.current = window.setTimeout(() => setOpen(true), 120);
  }

  function closeAfterDelay() {
    if (openTimer.current !== null) window.clearTimeout(openTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 200);
  }

  function onPanelKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(rootRef.current?.querySelectorAll<HTMLAnchorElement>("[data-menu-item]") ?? []);
    const current = items.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const next = current < 0 ? 0 : (current + direction + items.length) % items.length;
      items[next]?.focus();
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      (event.key === "Home" ? items[0] : items[items.length - 1])?.focus();
    }
  }

  return <div className="relative" data-menu-open={open} onBlur={(event) => {
    if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={onPanelKeyDown} onMouseEnter={openAfterDelay} onMouseLeave={closeAfterDelay} ref={rootRef}>
    <button aria-controls={id} aria-expanded={open} className="navbar-link inline-flex items-center gap-1 rounded-xl px-3 py-2.5 text-sm font-semibold transition" onClick={() => { cancelTimers(); setOpen((value) => !value); }} onKeyDown={(event) => {
      if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); window.requestAnimationFrame(() => rootRef.current?.querySelector<HTMLAnchorElement>("[data-menu-item]")?.focus()); }
    }} ref={triggerRef} type="button">
      {label}<ChevronDown aria-hidden="true" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} size={15} />
    </button>
    {open ? <div aria-label={`${label} links`} className="site-mega-panel absolute left-1/2 top-full z-[60] mt-3 w-[min(92vw,1080px)] -translate-x-1/2 rounded-3xl border border-line bg-page p-5 text-ink shadow-[0_24px_70px_rgba(15,26,23,0.18)] sm:p-7" id={id} role="region">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group) => <section aria-label={group.title} key={group.title}>
          <h2 className="mb-3 px-2 text-xs font-bold uppercase tracking-[0.15em] text-muted">{group.title}</h2>
          <ul className="space-y-1">
            {group.entries.map((entry) => {
              const Icon = iconByName[entry.icon] ?? House;
              return <li key={`${entry.title}-${entry.href}`}>
                <Link className="group flex items-start gap-3 rounded-2xl p-2.5 transition hover:bg-white focus-visible:bg-white" data-menu-item href={entry.href} onClick={() => setOpen(false)}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-light text-brand transition group-hover:bg-brand group-hover:text-white"><Icon aria-hidden="true" size={17} /></span>
                  <span><span className="block text-sm font-bold text-ink">{entry.title}</span><span className="mt-0.5 block text-xs leading-5 text-muted">{entry.description}</span></span>
                </Link>
              </li>;
            })}
          </ul>
        </section>)}
      </div>
    </div> : null}
  </div>;
}
