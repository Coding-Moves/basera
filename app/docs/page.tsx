import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownToLine, ArrowLeft, ArrowUpRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Project documentation",
  description: "Basera's product overview, current technical foundation, and build plan.",
};

const schemaGroups = [
  {
    title: "People and plans",
    tables: "profiles, dealers, dealer_members, packages, subscriptions, dealer_usage, payments",
  },
  {
    title: "Homes and media",
    tables:
      "areas, listings, listing_private_details, listing_photos, listing_photo_capture_metadata",
  },
  {
    title: "Member activity and moderation",
    tables: "saved_listings, visit_slots, visits, enquiries, reports, listing_views",
  },
];

const brandColors = [
  { name: "Emerald", value: "#0B4D3E", swatch: "bg-[#0B4D3E]" },
  { name: "Light emerald", value: "#13664F", swatch: "bg-[#13664F]" },
  { name: "Brass", value: "#D4A256", swatch: "bg-[#D4A256]" },
  { name: "Cream", value: "#F6F2EA", swatch: "bg-[#F6F2EA]" },
  { name: "Ink", value: "#0F1A17", swatch: "bg-[#0F1A17]" },
];

export default function DocsPage() {
  return (
    <main className="min-h-screen bg-page text-ink">
      <div className="site-shell">
        <header className="flex items-center justify-between gap-4 border-b border-line py-5 sm:py-7">
          <Link aria-label="Basera home" className="shrink-0" href="/">
            <Image
              alt="Basera"
              height={44}
              priority
              src="/brand/basera-logo-horizontal.svg"
              width={204}
              className="h-9 w-auto"
            />
          </Link>
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-brand-dark transition hover:bg-brand-light"
            href="/"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Home
          </Link>
        </header>

        <article className="mx-auto max-w-4xl py-12 sm:py-16">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-brand-dark">
            <span className="size-2 rounded-full bg-accent" />
            Basera project docs
          </div>

          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-[-0.055em] sm:text-6xl">
            A clear foundation for finding a place to call home.
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            Basera is a mobile-first rental home marketplace, beginning in Multan, Pakistan. This
            page explains the product direction and what the current repository actually provides.
          </p>

          <div className="mt-9 flex flex-col gap-3 rounded-3xl border border-line bg-white/80 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <p className="font-bold">Read the supplied product overview</p>
              <p className="mt-1 text-sm leading-6 text-muted">
                The PDF is the original MVP proposal. Features, pricing, and dates in it are plans,
                and may change as implementation continues.
              </p>
            </div>
            <a
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-white transition hover:bg-brand-dark"
              href="/docs/Basera-Project-Overview.pdf"
              rel="noreferrer"
              target="_blank"
            >
              <ArrowDownToLine aria-hidden="true" size={17} />
              Open overview PDF
              <ArrowUpRight aria-hidden="true" size={15} />
            </a>
          </div>

          <section className="mt-14" id="product">
            <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">Product direction</h2>
            <p className="mt-4 leading-7 text-muted">
              Basera helps people discover rental homes and connect with the people who manage
              them. One account can browse, save homes, request visits, and optionally create a
              lister profile. The first launch area is Multan.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-line bg-white/75 p-5">
                <h3 className="font-bold">Home seekers</h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Any signed-in member can find homes, save options, contact a lister, report a
                  problem, and arrange a visit. Owners and their team cannot act on their own listings.
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-white/75 p-5">
                <h3 className="font-bold">Owners, dealers, and agencies</h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Browse with the same account, then create one optional lister profile with a
                  contact phone and front-side CNIC photo stored in private storage. Add private
                  drafts, schedule viewing times, and manage requests. Agencies can add team
                  members within their package seats. Publishing requires profile review.
                  The database enforces agency membership and seat limits; member invitation and
                  removal screens are not included in this version.
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-white/75 p-5">
                <h3 className="font-bold">Administrators</h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Review lister profiles, listings, reports, and manual payment receipts through
                  controlled administrator workflows.
                </p>
              </div>
            </div>
            <div className="mt-9">
              <h3 className="text-lg font-extrabold tracking-[-0.025em]">Proposed listing packages</h3>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
                These amounts are the current monthly package values in the product overview and
                seed data. They are proposals, not a live purchase offer. The MVP plan describes
                manual JazzCash or Easypaisa receipt review; this version has no checkout screen.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { name: "Starter", price: "Free", listings: "1 listing", boosts: "No boosts" },
                  { name: "Standard", price: "Rs 2,500", listings: "5 listings", boosts: "1 boost" },
                  { name: "Pro", price: "Rs 6,000", listings: "20 listings", boosts: "5 boosts" },
                  { name: "Agency", price: "Rs 15,000", listings: "Unlimited listings", boosts: "15 boosts" },
                ].map((plan) => (
                  <div className="rounded-2xl border border-line bg-white/75 p-4" key={plan.name}>
                    <p className="text-sm font-bold">{plan.name}</p>
                    <p className="mt-2 text-lg font-extrabold text-brand-dark">{plan.price}</p>
                    <p className="mt-2 text-xs leading-5 text-muted">{plan.listings} · {plan.boosts}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="mt-14" id="current-status">
            <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">
              What is in this version
            </h2>
            <div className="mt-5 rounded-3xl border border-[#c8d9d0] bg-[#E6EEE9] p-5 sm:p-7">
              <p className="font-bold text-brand-dark">Implemented in this repository</p>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-ink">
                <li>Supabase email/password sign-in with one account and no forced role picker; browsing is the default.</li>
                <li>Public Multan home search, detail pages, saves, call requests, reports, and visit bookings for signed-in members, with self-listing actions blocked.</li>
                <li>Optional owner, dealer, or agency lister profiles; private CNIC verification images; private draft listings with 4–12 photos; and agency membership enforced against package seats.</li>
                <li>Admin-only lister and payment workflows guarded by the profile administrator flag. The first administrator flag must be set by a trusted operator.</li>
                <li>A responsive branded landing page for the rental marketplace.</li>
                <li>An installable web app manifest, phone icons, and mobile install guidance.</li>
                <li>A short branded opening animation with reduced-motion support.</li>
                <li>Versioned Supabase/Postgres schema, row-level access policies, storage policies, and database workflows.</li>
                <li>This documentation page and the original MVP overview PDF.</li>
              </ul>
            </div>
            <p className="mt-4 leading-7 text-muted">
              Listing plans and payments are not purchasable in the app. New lister profiles need
              administrator approval before homes can be published. The starter package allows
              one active listing; team seats follow the active package. Apply the new private
              verification-document migration before using CNIC onboarding on the hosted project.
            </p>
          </section>

          <section className="mt-14" id="architecture">
            <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">
              Technical foundation
            </h2>
            <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-white/80">
              <dl className="divide-y divide-line">
                <div className="grid gap-1 p-4 sm:grid-cols-[180px_1fr] sm:gap-5 sm:p-5">
                  <dt className="font-bold">Web app</dt>
                  <dd className="text-sm leading-6 text-muted">Next.js 15 App Router, React, TypeScript, and Tailwind CSS.</dd>
                </div>
                <div className="grid gap-1 p-4 sm:grid-cols-[180px_1fr] sm:gap-5 sm:p-5">
                  <dt className="font-bold">Database</dt>
                  <dd className="text-sm leading-6 text-muted">Supabase Postgres. MySQL is not part of this project plan or repository.</dd>
                </div>
                <div className="grid gap-1 p-4 sm:grid-cols-[180px_1fr] sm:gap-5 sm:p-5">
                  <dt className="font-bold">Identity and files</dt>
                  <dd className="text-sm leading-6 text-muted">Supabase Auth uses email/password and confirmation; Supabase Storage holds listing photos.</dd>
                </div>
                <div className="grid gap-1 p-4 sm:grid-cols-[180px_1fr] sm:gap-5 sm:p-5">
                  <dt className="font-bold">Hosting</dt>
                  <dd className="text-sm leading-6 text-muted">The app is built for Vercel deployment. Environment variables and hosted service state belong to the deployment configuration.</dd>
                </div>
              </dl>
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">
              Local development uses <code className="rounded bg-white px-1.5 py-0.5">.env.local</code> for the Supabase URL and public anon/publishable key. Never expose a Supabase service-role key in browser code.
            </p>
          </section>

          <section className="mt-14" id="data-and-privacy">
            <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">
              Data and privacy foundation
            </h2>
            <p className="mt-4 leading-7 text-muted">
              The current SQL foundation defines 18 application tables. Row-level security
              separates user and administrator access. Exact street addresses and captured photo
              location metadata live in private tables so public listing reads do not need to
              expose them.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {schemaGroups.map((group) => (
                <div className="rounded-2xl border border-line bg-white/75 p-5" key={group.title}>
                  <h3 className="font-bold">{group.title}</h3>
                  <p className="mt-2 break-words text-sm leading-6 text-muted">{group.tables}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">
              SQL migrations are the source of truth. The hosted Supabase project already contains
              the base schema; new migrations in an open PR are not live until they are applied.
            </p>
          </section>

          <section className="mt-14" id="brand">
            <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">Brand basics</h2>
            <p className="mt-4 leading-7 text-muted">
              The identity uses a roof over four windows, with one brass-lit window as the small
              moment of warmth. The animated mark is used for the opening screen; the horizontal
              logo is used for site navigation.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {brandColors.map((color) => (
                <div className="overflow-hidden rounded-2xl border border-line bg-white/80" key={color.name}>
                  <div className={`h-16 border-b border-line ${color.swatch}`} />
                  <div className="p-3">
                    <p className="text-sm font-bold">{color.name}</p>
                    <p className="mt-1 text-xs text-muted">{color.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-14" id="next-steps">
            <h2 className="text-2xl font-extrabold tracking-[-0.035em] sm:text-3xl">Build sequence</h2>
            <ol className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                "Finish mobile browser QA and verify a real signup and confirmation email.",
                "Apply the realtime and contact-visibility migrations after PR review.",
                "Bootstrap the first admin account through a controlled Supabase operation.",
                "Add package selection, manual payment receipts, and account/billing management.",
                "Add listing edits, richer search filters, and any requested owner communication tools.",
                "Recheck privacy, accessibility, performance, and real phone browsers before launch.",
              ].map((step, index) => (
                <li className="flex gap-3 rounded-2xl border border-line bg-white/75 p-4" key={step}>
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-light text-xs font-extrabold text-brand-dark">
                    {index + 1}
                  </span>
                  <span className="text-sm leading-6 text-muted">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <footer className="mt-16 flex flex-col gap-3 border-t border-line pt-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
            <span>Basera · A place to feel at home.</span>
            <Link className="font-bold text-brand-dark hover:underline" href="/">
              Return to Basera
            </Link>
          </footer>
        </article>
      </div>
    </main>
  );
}
