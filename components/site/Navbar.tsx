import Image from "next/image";
import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { ScrollAwareHeader } from "@/components/scroll-aware-header";
import { getListerContexts, getProfile, getSessionUser } from "@/lib/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { landingAreas } from "@/lib/landing-data";
import { MegaMenu, type MegaMenuGroup } from "@/components/site/MegaMenu";
import { MobileMenu, type MobileMenuSection } from "@/components/site/MobileMenu";
import { UserRound } from "lucide-react";
import { EnquiriesNavLink } from "@/components/enquiries-nav-link";

const rentalGroups: MegaMenuGroup[] = [
  { title: "Find a rental", entries: [
    { title: "Homes", description: "Houses, portions and flats", href: "/search?category=homes", icon: "home" },
    { title: "Rooms", description: "Private rooms around Multan", href: "/search?category=rooms", icon: "room" },
    { title: "Hostels", description: "Shared and private hostel stays", href: "/search?category=hostels", icon: "hostel" },
  ] },
  { title: "By monthly budget", entries: [
    { title: "Under Rs 20,000", description: "Set a lower monthly limit", href: "/search?category=homes&max=20000", icon: "price" },
    { title: "Rs 20,000–40,000", description: "Browse this rent range", href: "/search?category=homes&min=20000&max=40000", icon: "price" },
    { title: "Rs 40,000–60,000", description: "Browse this rent range", href: "/search?category=homes&min=40000&max=60000", icon: "price" },
    { title: "Rs 60,000 and up", description: "See higher-budget homes", href: "/search?category=homes&min=60000", icon: "price" },
  ] },
  { title: "Plan your search", entries: [
    { title: "How Basera works", description: "From choosing an area to arranging a visit", href: "/docs", icon: "visit" },
    { title: "Photos and details", description: "Know what to compare in a listing", href: "/docs", icon: "camera" },
  ] },
];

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
    { title: "Sign in to Basera", description: "Use one account to find or list homes", href: "/login", icon: "shield" },
  ] },
  { title: "Need a hand?", entries: [
    { title: "Basera guide", description: "Learn how to list and manage a rental home", href: "/docs", icon: "visit" },
  ] },
];

const mobileSections: MobileMenuSection[] = [
  { label: "Rent", groups: rentalGroups },
  { label: "Areas", groups: areaGroups },
  { label: "For owners", groups: listerGroups },
];

export async function Navbar({ overlayOnTop = false }: { overlayOnTop?: boolean }) {
  const user = getSupabasePublicConfig() ? await getSessionUser() : null;
  const profile = user ? await getProfile(user.id) : null;
  const listers = user ? await getListerContexts(user.id) : [];
  const hasLister = listers.length > 0;
  const isAdmin = Boolean(profile?.is_admin);
  const dealerIds = listers.map((lister) => lister.profile_id);
  let initialEnquiryCount = 0;
  if (user && dealerIds.length) {
    const supabase = await createClient();
    const [enquiries, visits] = await Promise.all([
      supabase.from("enquiries").select("id", { count: "exact", head: true }).in("dealer_id", dealerIds).in("kind", ["call", "whatsapp"]).eq("state", "new"),
      supabase.from("visits").select("id", { count: "exact", head: true }).in("dealer_id", dealerIds).eq("status", "pending"),
    ]);
    initialEnquiryCount = (enquiries.count ?? 0) + (visits.count ?? 0);
  }

  const profileInitials = profile?.full_name?.trim() ? profile.full_name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() : "";

  return <ScrollAwareHeader keepVisible={Boolean(user)} overlayOnTop={overlayOnTop}>
    <Link aria-label="Basera home" className="navbar-brand flex shrink-0 items-center" href="/">
      <Image alt="Basera" className="navbar-logo-dark h-9 w-auto" height={44} priority src="/brand/basera-logo-horizontal.svg" width={204} />
      <Image alt="" aria-hidden="true" className="navbar-logo-light h-9 w-auto" height={44} priority src="/brand/basera-logo-horizontal-cream.svg" width={204} />
    </Link>
    <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
      <Link className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/search">Find a home</Link>
      <MegaMenu groups={areaGroups} label="Areas" />
      <MegaMenu groups={listerGroups} label="For owners" />
      <Link className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/docs">About</Link>
    </nav>
    <div className="ml-auto hidden items-center gap-2 lg:flex">
      {user ? <>
        <Link className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/saved">Saved homes</Link>
        <Link className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/visits">My visits</Link>
        {hasLister ? <><EnquiriesNavLink className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" dealerIds={dealerIds} initialCount={initialEnquiryCount}/><Link className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/dealer">My listings</Link></> : null}
        {isAdmin ? <Link className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/admin">Admin</Link> : null}
        <Link aria-label="View and edit profile" className="ml-1 grid size-10 shrink-0 place-items-center rounded-full border border-brand/20 bg-brand-light text-sm font-extrabold text-brand-dark transition hover:-translate-y-0.5 hover:bg-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" href="/profile" title="Profile">
          {profileInitials || <UserRound aria-hidden="true" size={18} />}
        </Link>
        <SignOutButton />
      </> : <Link className="navbar-signin rounded-xl border border-current/25 px-4 py-2.5 text-sm font-bold transition hover:bg-white/15" href="/login">Sign in</Link>}
      {!hasLister ? <Link className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-ink shadow-sm transition hover:-translate-y-0.5 hover:brightness-95" href="/dealer/onboarding">List my property</Link> : null}
    </div>
    <MobileMenu dealerIds={dealerIds} enquiryCount={initialEnquiryCount} isAdmin={isAdmin} isSignedIn={Boolean(user)} hasLister={hasLister} profileInitials={profileInitials} sections={mobileSections} />
  </ScrollAwareHeader>;
}
