import Image from "next/image";
import Link from "next/link";
import { landingAreas } from "@/lib/landing-data";

const columns = [
  { title: "Rent", links: [{ label: "Find a home", href: "/search" }, { label: "Houses", href: "/search?category=homes" }, { label: "Rooms", href: "/search?category=rooms" }, { label: "Hostels", href: "/search?category=hostels" }] },
  { title: "Areas", links: landingAreas.map((area) => ({ label: area.name, href: `/search?area=${area.slug}` })) },
  { title: "Homeowners", links: [{ label: "List a property", href: "/dealer/onboarding" }, { label: "Packages and pricing", href: "/pricing" }, { label: "Sign in", href: "/login" }, { label: "My listings", href: "/dealer" }] },
  { title: "Company", links: [{ label: "How Basera works", href: "/#how-it-works" }, { label: "Privacy policy", href: "/privacy" }, { label: "Terms of use", href: "/terms" }, { label: "Create an account", href: "/login" }] },
];

export function Footer() {
  return <footer className="site-footer">
    <div className="site-content">
      <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_repeat(4,1fr)] lg:gap-8 lg:py-16">
        <div className="max-w-xs"><Link aria-label="Basera home" className="inline-flex min-h-11 items-center" href="/"><Image alt="Basera" height={44} src="/brand/basera-logo-horizontal-cream.svg" width={204} /></Link><p className="mt-4 text-sm leading-6 text-white/65">A place to feel at home. Find rentals and connect with local owners in Multan.</p></div>
        {columns.map((column) => <nav aria-label={`${column.title} links`} key={column.title}><h2 className="text-sm font-bold text-white">{column.title}</h2><ul className="mt-4 space-y-1">{column.links.map((link) => <li key={`${column.title}-${link.label}`}><Link className="inline-flex min-h-11 min-w-11 items-center text-sm text-white/65 transition hover:text-white" href={link.href}>{link.label}</Link></li>)}</ul></nav>)}
      </div>
      <div className="flex flex-col gap-3 border-t border-white/15 py-5 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex flex-wrap items-center gap-x-1">© {new Date().getFullYear()} Basera. A project by <a className="inline-flex min-h-11 items-center font-semibold text-white/80 hover:text-white" href="https://codingmoves.com" rel="noreferrer" target="_blank">Coding Moves · codingmoves.com</a></p>
        <a className="inline-flex min-h-11 w-fit items-center hover:text-white" href="https://www.pexels.com/photo/woman-in-pink-robe-sitting-on-couch-beside-woman-in-white-long-sleeve-shirt-9345680/" rel="noreferrer" target="_blank">Hero photo by Anna Pou / Pexels</a>
      </div>
    </div>
  </footer>;
}
