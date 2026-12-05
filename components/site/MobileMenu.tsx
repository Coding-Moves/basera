"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronDown, Heart, Menu, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useId, useRef, useState } from "react";
import type { MegaMenuGroup } from "@/components/site/MegaMenu";
import { AccountMenuSections, type AccountMenuProps } from "@/components/site/UserMenu";

export type MobileMenuSection = { label: string; groups: MegaMenuGroup[] };

export function MobileMenu({ isSignedIn, hasLister, sections, accountMenu, savedCount, notificationCount }: { isSignedIn: boolean; hasLister: boolean; sections: MobileMenuSection[]; accountMenu: AccountMenuProps; savedCount: number; notificationCount: number }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (event.key === "Tab") {
        const items = Array.from(sheetRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), summary") ?? []).filter((item) => item.getClientRects().length > 0);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  function closeMenu() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  return <>
    <div className="flex items-center gap-2 lg:hidden">
      <button aria-controls={`${titleId}-sheet`} aria-expanded={open} aria-label={open ? "Close navigation menu" : "Open navigation menu"} className="grid size-11 place-items-center rounded-xl border border-current/20 bg-white/10 transition hover:bg-white/20" data-menu-open={open} onClick={() => setOpen((value) => !value)} ref={triggerRef} type="button">
        {open ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
      </button>
    </div>
    {open && typeof document !== "undefined" ? createPortal(<div aria-labelledby={titleId} aria-modal="true" className="mobile-menu-sheet fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-page text-ink lg:hidden" id={`${titleId}-sheet`} ref={sheetRef} role="dialog" tabIndex={-1}>
      <div className="flex min-h-16 items-center justify-between gap-3 border-b border-line px-5">
        <Link aria-label="Basera home" className="inline-flex min-h-11 items-center" href="/" onClick={closeMenu}><Image alt="Basera" className="h-8 w-auto" height={44} src="/brand/basera-logo-horizontal.svg" width={204} /></Link>
        <div className="flex items-center gap-1">
          {isSignedIn ? <>
            <MobileUtilityLink count={savedCount} href="/saved" label="Saved homes"><Heart aria-hidden="true" size={19} /></MobileUtilityLink>
            <MobileUtilityLink count={notificationCount} href={hasLister ? "/dealer/enquiries" : "/visits"} label="Notifications"><Bell aria-hidden="true" size={19} /></MobileUtilityLink>
          </> : null}
          <button aria-label="Close menu" className="grid size-11 place-items-center rounded-xl border border-line bg-white text-brand-dark" onClick={closeMenu} ref={closeRef} type="button"><X aria-hidden="true" size={20} /></button>
        </div>
      </div>
      <nav aria-labelledby={titleId} className="flex-1 px-5 pb-6 pt-4">
        <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.17em] text-muted" id={titleId}>Browse</h2>
        <Link className="mobile-menu-row" href="/search" onClick={closeMenu}>Find a home</Link>
        {sections.map((section) => <details className="group border-b border-line" key={section.label}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-base font-bold [&::-webkit-details-marker]:hidden">
            {section.label}<ChevronDown aria-hidden="true" className="text-muted transition-transform group-open:rotate-180" size={18} />
          </summary>
          <div className="pb-3 pl-2">
            {section.groups.flatMap((group) => group.entries).map((entry) => <Link className="mobile-menu-row min-h-12 pl-3 text-sm" href={entry.href} key={`${entry.title}-${entry.href}`} onClick={closeMenu}>
              <span>{entry.title}</span><span className="text-xs font-normal text-muted">{entry.description}</span>
            </Link>)}
          </div>
        </details>)}
        {hasLister ? <Link className="mobile-menu-row" href="/dealer" onClick={closeMenu}>My listings</Link> : null}
        <Link className="mobile-menu-row" href="/#how-it-works" onClick={closeMenu}>How it works</Link>
        {isSignedIn ? <div className="mobile-account-menu"><AccountMenuSections {...accountMenu} onNavigate={closeMenu} /></div> : null}
      </nav>
      {!isSignedIn ? <div className="sticky bottom-0 grid gap-3 border-t border-line bg-page p-5 sm:grid-cols-2">
        <Link className="inline-flex min-h-12 items-center justify-center rounded-xl border border-line bg-white px-5 text-sm font-bold text-brand-dark" href="/login" onClick={closeMenu}>Sign in</Link>
        <Link className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 text-sm font-bold text-ink transition hover:brightness-95" href="/dealer/onboarding" onClick={closeMenu}>List my property</Link>
      </div> : null}
    </div>, document.body) : null}
  </>;
}

function MobileUtilityLink({ href, label, count, children }: { href: string; label: string; count: number; children: React.ReactNode }) {
  return <Link aria-label={count ? `${label}, ${count} updates` : label} className="mobile-utility-link" href={href} title={label}>
    {children}{count ? <span aria-hidden="true" className="navbar-count-badge">{count > 99 ? "99+" : count}</span> : null}
  </Link>;
}
