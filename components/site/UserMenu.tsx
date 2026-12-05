"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Building2, CalendarDays, ChevronDown, CircleHelp, Heart, LayoutDashboard, Package, Settings, UserRound } from "lucide-react";
import { LazySignOutButton } from "@/components/lazy-sign-out-button";

export type AccountMenuProps = {
  fullName: string;
  email: string;
  phone: string;
  initials: string;
  avatarUrl: string | null;
  hasLister: boolean;
  savedCount: number;
  upcomingVisits: number;
  newEnquiries: number;
  isAdmin: boolean;
  onNavigate?: () => void;
  menuItems?: boolean;
};

function MenuLink({ href, children, trailing, onClick, menuItem = false }: { href: string; children: ReactNode; trailing?: ReactNode; onClick?: () => void; menuItem?: boolean }) {
  return <Link className="user-menu-row" href={href} onClick={onClick} role={menuItem ? "menuitem" : undefined} tabIndex={menuItem ? -1 : undefined}>
    {children}{trailing ? <span className="user-menu-trailing">{trailing}</span> : null}
  </Link>;
}

export function AccountMenuSections(props: AccountMenuProps) {
  const { fullName, email, phone, initials, avatarUrl, hasLister, savedCount, upcomingVisits, newEnquiries, isAdmin, onNavigate, menuItems = false } = props;
  const menuRole = menuItems ? { role: "menuitem" as const, tabIndex: -1 } : {};
  return <>
    <div aria-label={menuItems ? "Account profile" : undefined} className="user-menu-profile" role={menuItems ? "group" : undefined}>
      <Avatar fullName={fullName} initials={initials} avatarUrl={avatarUrl} className="size-12 text-sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-extrabold text-ink">{fullName || "Your account"}</p>
        <p className="mt-0.5 truncate text-xs text-muted">{phone || email}</p>
        <Link className="mt-1 inline-flex min-h-7 items-center text-xs font-bold text-brand hover:underline" href="/profile" onClick={onNavigate} {...menuRole}>View profile <span aria-hidden="true" className="ml-1">→</span></Link>
      </div>
    </div>
    <section aria-label="Find a home" className="user-menu-section" role={menuItems ? "group" : undefined}>
      <h2 className="user-menu-heading">Find a home</h2>
      <MenuLink href="/saved" onClick={onNavigate} menuItem={menuItems} trailing={<span>{savedCount}</span>}><Heart aria-hidden="true" size={17} />Saved homes</MenuLink>
      <MenuLink href="/visits" onClick={onNavigate} menuItem={menuItems} trailing={upcomingVisits ? `${upcomingVisits} upcoming` : "0 upcoming"}><CalendarDays aria-hidden="true" size={17} />My visits</MenuLink>
    </section>
    <section aria-label={hasLister ? "My listings" : "List your property"} className="user-menu-section" role={menuItems ? "group" : undefined}>
      {hasLister ? <>
        <h2 className="user-menu-heading">My listings</h2>
        <MenuLink href="/dealer" onClick={onNavigate} menuItem={menuItems}><LayoutDashboard aria-hidden="true" size={17} />Dashboard</MenuLink>
        <MenuLink href="/dealer/enquiries" onClick={onNavigate} menuItem={menuItems} trailing={newEnquiries > 0 ? <span className="user-menu-new-count">{newEnquiries} new</span> : null}><CalendarDays aria-hidden="true" size={17} />Enquiries</MenuLink>
        <MenuLink href="/dealer" onClick={onNavigate} menuItem={menuItems}><Building2 aria-hidden="true" size={17} />My properties</MenuLink>
        <MenuLink href="/pricing" onClick={onNavigate} menuItem={menuItems}><Package aria-hidden="true" size={17} />Packages</MenuLink>
      </> : <>
        <MenuLink href="/dealer/onboarding" onClick={onNavigate} menuItem={menuItems}><Building2 aria-hidden="true" size={17} />List your property <span aria-hidden="true" className="ml-auto">+</span></MenuLink>
      </>}
    </section>
    <div aria-label="Account links" className="user-menu-section" role={menuItems ? "group" : undefined}>
      <div className="grid grid-cols-2 gap-1">
        <MenuLink href="/profile" onClick={onNavigate} menuItem={menuItems}><Settings aria-hidden="true" size={17} />Settings</MenuLink>
        <MenuLink href="/#how-it-works" onClick={onNavigate} menuItem={menuItems}><CircleHelp aria-hidden="true" size={17} />Help</MenuLink>
      </div>
      {isAdmin ? <MenuLink href="/admin" onClick={onNavigate} menuItem={menuItems}><Settings aria-hidden="true" size={17} />Admin</MenuLink> : null}
    </div>
    <div aria-label="Sign out" className="user-menu-signout" role={menuItems ? "group" : undefined}>
      <LazySignOutButton className="user-menu-signout-button" role={menuItems ? "menuitem" : undefined} />
    </div>
  </>;
}

function Avatar({ fullName, initials, avatarUrl, className = "" }: { fullName: string; initials: string; avatarUrl: string | null; className?: string }) {
  return <span aria-label={`${fullName || "Account"} avatar`} className={`user-menu-avatar ${className}`}>
    {avatarUrl ? <Image alt="" className="rounded-full object-cover" fill sizes="48px" src={avatarUrl} unoptimized /> : initials || <UserRound aria-hidden="true" size={18} />}
  </span>;
}

export function UserMenu(props: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const closeEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, [open]);

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[role='menuitem']:not([disabled])"));
    if (!items.length) return;
    const current = items.indexOf(document.activeElement as HTMLElement);
    let target: number | undefined;
    if (event.key === "ArrowDown") target = (current + 1) % items.length;
    else if (event.key === "ArrowUp") target = (current - 1 + items.length) % items.length;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = items.length - 1;
    if (target !== undefined) {
      event.preventDefault();
      items[target].focus();
    }
  }

  return <div className="user-menu-root relative" ref={rootRef}>
    <button aria-expanded={open} aria-haspopup="menu" aria-label={open ? "Close profile menu" : "Open profile menu"} className="user-menu-trigger" onClick={(event) => {
      const next = !open;
      setOpen(next);
      if (next && event.detail === 0) window.requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus());
    }} onKeyDown={(event) => {
      if (event.key === "ArrowDown" && !open) {
        event.preventDefault();
        setOpen(true);
        window.requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus());
      }
    }} ref={triggerRef} type="button">
      <Avatar fullName={props.fullName} initials={props.initials} avatarUrl={props.avatarUrl} className="size-10 text-xs" />
      <ChevronDown aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} size={15} />
    </button>
    {open ? <div aria-label="Profile menu" className="user-menu-panel" onKeyDown={handleMenuKeyDown} role="menu">
      <AccountMenuSections {...props} menuItems onNavigate={() => setOpen(false)} />
    </div> : null}
  </div>;
}
