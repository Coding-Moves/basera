import Image from "next/image";
import Link from "next/link";
import { Bell, Heart } from "lucide-react";
import { ScrollAwareHeader } from "@/components/scroll-aware-header";
import { getListerContexts, getProfile, getSessionUser } from "@/lib/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { landingAreas } from "@/lib/landing-data";
import { MegaMenu, type MegaMenuGroup } from "@/components/site/MegaMenu";
import { MobileMenu, type MobileMenuSection } from "@/components/site/MobileMenu";
import { UserMenu, type AccountMenuProps } from "@/components/site/UserMenu";

const areaGroups: MegaMenuGroup[] = [
  { title: "Popular areas", entries: landingAreas.slice(0, 4).map((area) => ({ title: area.name, description: `Browse rentals around ${area.name}`, href: `/search?area=${area.slug}`, icon: "area" })) },
  { title: "More neighborhoods", entries: landingAreas.slice(4).map((area) => ({ title: area.name, description: `Browse rentals around ${area.name}`, href: `/search?area=${area.slug}`, icon: "area" })) },
  { title: "Explore Multan", entries: [
    { title: "All neighborhoods", description: "Compare available rentals across Multan", href: "/search", icon: "area" },
    { title: "List in your area", description: "Share a home with local renters", href: "/dealer/onboarding", icon: "owner" },
  ] },
];

const listerGroups: MegaMenuGroup[] = [
  { title: "Get started", entries: [
    { title: "List a property", description: "Create a home listing with photos", href: "/dealer/onboarding", icon: "post" },
    { title: "Packages and pricing", description: "See the current proposal for homeowners", href: "/#packages", icon: "package" },
    { title: "Publishing your home", description: "Choose when a complete listing appears in search", href: "/docs", icon: "post" },
  ] },
  { title: "Manage your homes", entries: [
    { title: "My listings", description: "Manage drafts, listings, visits and requests", href: "/dealer", icon: "owner" },
    { title: "Enquiries inbox", description: "Reply to calls, WhatsApp and visit requests", href: "/dealer/enquiries", icon: "visit" },
    { title: "Viewing schedule", description: "Add or remove open times for visits", href: "/dealer/slots", icon: "visit" },
  ] },
];

function CountBadge({ count }: { count: number }) {
  if (!count) return null;
  return <span aria-hidden="true" className="navbar-count-badge">{count > 99 ? "99+" : count}</span>;
}

function CountIconLink({ href, label, count, children }: { href: string; label: string; count: number; children: React.ReactNode }) {
  return <Link aria-label={count ? `${label}, ${count} updates` : label} className="navbar-icon-link" href={href} title={label}>
    {children}<CountBadge count={count} />
  </Link>;
}

export async function Navbar({ overlayOnTop = false }: { overlayOnTop?: boolean }) {
  const user = getSupabasePublicConfig() ? await getSessionUser() : null;
  const profile = user ? await getProfile(user.id) : null;
  const listers = user ? await getListerContexts(user.id) : [];
  const hasLister = listers.length > 0;
  const isAdmin = Boolean(profile?.is_admin);
  const dealerIds = listers.map((lister) => lister.profile_id);
  let savedCount = 0;
  let upcomingVisits = 0;
  let newEnquiries = 0;
  let notificationCount = 0;

  if (user) {
    const supabase = await createClient();
    const [saved, dealerEnquiries, dealerVisits, renterVisits] = await Promise.all([
      supabase.from("saved_listings").select("listing_id", { count: "exact", head: true }).eq("tenant_id", user.id),
      dealerIds.length ? supabase.from("enquiries").select("id", { count: "exact", head: true }).in("dealer_id", dealerIds).in("kind", ["call", "whatsapp"]).eq("state", "new") : Promise.resolve({ count: 0 }),
      dealerIds.length ? supabase.from("visits").select("id", { count: "exact", head: true }).in("dealer_id", dealerIds).eq("status", "pending") : Promise.resolve({ count: 0 }),
      supabase.from("visits").select("id, slot_id, status, created_at, updated_at").eq("tenant_id", user.id).order("created_at", { ascending: false }).limit(200),
    ]);
    savedCount = saved.count ?? 0;
    const tenantVisits = renterVisits.data ?? [];
    const slotIds = tenantVisits.map((visit) => visit.slot_id);
    const slots = slotIds.length
      ? await supabase.from("visit_slots").select("id, starts_at").in("id", slotIds)
      : { data: [] };
    const slotStarts = new Map((slots.data ?? []).map((slot) => [slot.id, new Date(slot.starts_at).getTime()]));
    const now = Date.now();
    upcomingVisits = tenantVisits.filter((visit) =>
      (visit.status === "pending" || visit.status === "confirmed") && (slotStarts.get(visit.slot_id) ?? 0) > now,
    ).length;
    const visitUpdates = tenantVisits.filter((visit) =>
      visit.status !== "pending" && new Date(visit.updated_at).getTime() > new Date(visit.created_at).getTime(),
    ).length;
    newEnquiries = (dealerEnquiries.count ?? 0) + (dealerVisits.count ?? 0);
    notificationCount = newEnquiries + visitUpdates;
  }

  const initials = profile?.full_name?.trim()
    ? profile.full_name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
    : "";
  const accountMenu: AccountMenuProps = {
    fullName: profile?.full_name?.trim() || user?.email?.split("@")[0] || "Your account",
    email: user?.email ?? "",
    phone: profile?.phone ?? "",
    initials,
    avatarUrl: profile?.avatar_url ?? null,
    hasLister,
    savedCount,
    upcomingVisits,
    newEnquiries,
    isAdmin,
  };
  const mobileSections: MobileMenuSection[] = [
    { label: "Areas", groups: areaGroups },
    ...(!hasLister ? [{ label: "For owners", groups: listerGroups }] : []),
  ];

  return <ScrollAwareHeader keepVisible={Boolean(user)} overlayOnTop={overlayOnTop}>
    <Link aria-label="Basera home" className="navbar-brand flex min-h-11 shrink-0 items-center" href="/">
      <Image alt="Basera" className="navbar-logo-dark h-9 w-auto" height={44} priority src="/brand/basera-logo-horizontal.svg" width={204} />
      <Image alt="" aria-hidden="true" className="navbar-logo-light h-9 w-auto" height={44} priority src="/brand/basera-logo-horizontal-cream.svg" width={204} />
    </Link>
    <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
      <Link className="navbar-link inline-flex min-h-11 items-center rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/search">Find a home</Link>
      <MegaMenu groups={areaGroups} label="Areas" />
      {hasLister
        ? <Link className="navbar-link inline-flex min-h-11 items-center rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/dealer">My listings</Link>
        : <MegaMenu groups={listerGroups} label="For owners" />}
      <Link className="navbar-link inline-flex min-h-11 items-center rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/#how-it-works">How it works</Link>
    </nav>
    <div className="ml-auto hidden items-center gap-2 lg:flex">
      {user ? <>
        <CountIconLink count={savedCount} href="/saved" label="Saved homes"><Heart aria-hidden="true" size={20} /></CountIconLink>
        <CountIconLink count={notificationCount} href={hasLister ? "/dealer/enquiries" : "/visits"} label="Notifications"><Bell aria-hidden="true" size={20} /></CountIconLink>
        <UserMenu {...accountMenu} />
      </> : <>
        <Link className="navbar-signin inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-current/25 px-4 py-2.5 text-sm font-bold transition hover:bg-white/15" href="/login">Sign in</Link>
        <Link className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-ink shadow-sm transition hover:-translate-y-0.5 hover:brightness-95" href="/dealer/onboarding">List my property</Link>
      </>}
    </div>
    <MobileMenu accountMenu={accountMenu} hasLister={hasLister} isSignedIn={Boolean(user)} notificationCount={notificationCount} savedCount={savedCount} sections={mobileSections} />
  </ScrollAwareHeader>;
}
