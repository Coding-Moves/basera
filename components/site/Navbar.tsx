import Image from "next/image";
import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { ScrollAwareHeader } from "@/components/scroll-aware-header";
import { getProfile, getSessionUser } from "@/lib/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { landingAreas } from "@/lib/landing-data";
import { MegaMenu, type MegaMenuGroup } from "@/components/site/MegaMenu";
import { MobileMenu, type MobileMenuSection } from "@/components/site/MobileMenu";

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
    { title: "List in your area", description: "Share a home with local renters", href: "/welcome", icon: "owner" },
  ] },
];

const dealerGroups: MegaMenuGroup[] = [
  { title: "Get started", entries: [
    { title: "List a property", description: "Create a home listing with photos", href: "/welcome", icon: "post" },
    { title: "Packages and pricing", description: "See the current proposal for listers", href: "/#packages", icon: "package" },
    { title: "How profile review works", description: "Listings go public after account review", href: "/docs", icon: "verified" },
  ] },
  { title: "Manage your homes", entries: [
    { title: "Owner and dealer dashboard", description: "Manage drafts, listings, visits and requests", href: "/dealer", icon: "owner" },
    { title: "Sign in as a lister", description: "Open your Basera account", href: "/login", icon: "shield" },
  ] },
  { title: "Need a hand?", entries: [
    { title: "Basera guide", description: "Learn how listing and review work", href: "/docs", icon: "visit" },
  ] },
];

const mobileSections: MobileMenuSection[] = [
  { label: "Rent", groups: rentalGroups },
  { label: "Areas", groups: areaGroups },
  { label: "For dealers", groups: dealerGroups },
];

export async function Navbar({ overlayOnTop = false }: { overlayOnTop?: boolean }) {
  const user = getSupabasePublicConfig() ? await getSessionUser() : null;
  const profile = user ? await getProfile(user.id) : null;
  const role = profile?.role ?? null;

  return <ScrollAwareHeader overlayOnTop={overlayOnTop}>
    <Link aria-label="Basera home" className="navbar-brand flex shrink-0 items-center" href="/">
      <Image alt="Basera" className="navbar-logo-dark h-9 w-auto" height={44} priority src="/brand/basera-logo-horizontal.svg" width={204} />
      <Image alt="" aria-hidden="true" className="navbar-logo-light h-9 w-auto" height={44} priority src="/brand/basera-logo-horizontal-cream.svg" width={204} />
    </Link>
    <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
      <MegaMenu groups={rentalGroups} label="Rent" />
      <MegaMenu groups={areaGroups} label="Areas" />
      <MegaMenu groups={dealerGroups} label="For dealers" />
      <Link className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/docs">About</Link>
    </nav>
    <div className="ml-auto hidden items-center gap-2 lg:flex">
      {role === "tenant" ? <><Link className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/saved">Saved homes</Link><Link className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/visits">My visits</Link></> : null}
      {role === "dealer" ? <Link className="navbar-link rounded-xl px-3 py-2.5 text-sm font-semibold transition" href="/dealer">My homes</Link> : null}
      {role ? <SignOutButton /> : <Link className="navbar-signin rounded-xl border border-current/25 px-4 py-2.5 text-sm font-bold transition hover:bg-white/15" href="/login">Sign in</Link>}
      <Link className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-ink shadow-sm transition hover:-translate-y-0.5 hover:brightness-95" href={role === "dealer" ? "/dealer/new" : "/welcome"}>{role === "dealer" ? "Add a home" : "List your property"}</Link>
    </div>
    <MobileMenu role={role} sections={mobileSections} />
  </ScrollAwareHeader>;
}
