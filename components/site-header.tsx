import Image from "next/image";
import Link from "next/link";
import { getProfile, getSessionUser } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function SiteHeader() {
  const user = getSupabasePublicConfig() ? await getSessionUser() : null;
  const profile = user ? await getProfile(user.id) : null;

  return (
    <header className="site-shell flex items-center justify-between gap-4 py-5">
      <Link aria-label="Basera home" className="flex shrink-0 items-center" href="/">
        <Image alt="Basera" className="h-9 w-auto" height={44} priority src="/brand/basera-logo-horizontal.svg" width={204} />
      </Link>
      <nav aria-label="Main navigation" className="flex items-center gap-2 text-sm font-semibold">
        <Link className="rounded-full px-3 py-2 text-brand-dark hover:bg-brand-light" href="/">Find a home</Link>
        {profile?.role === "dealer" ? <Link className="rounded-full px-3 py-2 text-brand-dark hover:bg-brand-light" href="/dealer">My listings</Link> : null}
        {profile?.role === "tenant" ? <><Link className="rounded-full px-3 py-2 text-brand-dark hover:bg-brand-light" href="/saved">Saved</Link><Link className="rounded-full px-3 py-2 text-brand-dark hover:bg-brand-light" href="/visits">Visits</Link></> : null}
        {user ? <SignOutButton /> : <Link className="rounded-full bg-brand px-4 py-2 text-white hover:opacity-90" href="/login">Sign in</Link>}
      </nav>
    </header>
  );
}
