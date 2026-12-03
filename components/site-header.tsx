import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";
import { getProfile, getSessionUser } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function SiteHeader() {
  const user = getSupabasePublicConfig() ? await getSessionUser() : null;
  const profile = user ? await getProfile(user.id) : null;

  return <header className="site-shell z-50 flex items-center justify-between gap-3 py-4 sm:py-5">
    <Link aria-label="Basera home" className="flex shrink-0 items-center" href="/">
      <Image alt="Basera" className="h-9 w-auto" height={44} priority src="/brand/basera-logo-horizontal.svg" width={204} />
    </Link>
    <nav aria-label="Main navigation" className="hidden items-center gap-1 text-sm font-semibold sm:flex">
      <NavigationLinks role={profile?.role ?? null} />
    </nav>
    <details className="site-mobile-menu relative sm:hidden">
      <summary aria-label="Open navigation menu" className="flex size-11 cursor-pointer list-none items-center justify-center rounded-xl border border-line bg-white text-brand-dark shadow-sm transition hover:bg-brand-light [&::-webkit-details-marker]:hidden">
        <Menu aria-hidden="true" size={20} />
      </summary>
      <nav aria-label="Mobile navigation" className="absolute right-0 top-full z-50 mt-2 flex w-56 flex-col gap-1 rounded-2xl border border-line bg-white p-2 text-sm font-semibold shadow-[0_16px_48px_rgba(23,43,53,0.18)]">
        <NavigationLinks role={profile?.role ?? null} />
      </nav>
    </details>
  </header>;
}

function NavigationLinks({ role }: { role: string | null }) {
  const linkClass = "rounded-xl px-3 py-2.5 text-brand-dark transition hover:bg-brand-light";
  return <>
    <Link className={linkClass} href="/">Find a home</Link>
    {role === "dealer" ? <Link className={linkClass} href="/dealer">My listings</Link> : <Link className={linkClass} href="/welcome">List a home</Link>}
    {role === "tenant" ? <><Link className={linkClass} href="/saved">Saved homes</Link><Link className={linkClass} href="/visits">My visits</Link></> : null}
    {role === "admin" ? <Link className={linkClass} href="/admin">Admin</Link> : null}
    {role ? <span className="px-2 py-1 sm:p-0"><SignOutButton /></span> : <Link className="rounded-xl bg-brand px-4 py-2.5 text-white transition hover:bg-brand-dark" href="/login">Sign in</Link>}
  </>;
}
