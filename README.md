# Basera

Basera is a mobile-first rental home marketplace for Multan, Pakistan. The first release is planned for tenants, property dealers and owners, with an admin role for review and support.

## First release direction

- **Web app:** Next.js 15 App Router and TypeScript, deployed on Vercel.
- **Data and identity:** Supabase Postgres, Auth and Storage. There is no separate Express service.
- **Forms and UI:** Tailwind CSS, shadcn/ui conventions, React Hook Form and Zod.
- **Payments:** manual JazzCash/Easypaisa receipt review for the first release; no payment gateway yet.
- **Launch area:** Multan only. More cities and phone OTP are later work.

Postgres is the database selected in the supplied MVP plan. This repository does not configure MySQL.

## Project documentation

The in-app [project documentation](app/docs/page.tsx) describes the current code and the product direction. The supplied [MVP overview PDF](public/docs/Basera-Project-Overview.pdf) is a planning reference; its proposed features and package prices are not a statement that those features are already live.

## Repository map

```text
app/                         Next.js App Router and global styles
components.json              shadcn/ui generator settings
lib/supabase/                Browser, server and middleware clients
supabase/config.toml         Local Supabase development settings
supabase/migrations/         Versioned schema, access policies and workflows
supabase/seed.sql            Package and Multan area reference data
.github/workflows/ci.yml     Lint, typecheck and production build on PRs
```

The opening page is a branded shell. Authentication screens, search, property pages and dealer tools are intentionally the next implementation phases. A short brand animation appears when a page session first opens; the animated mark respects the browser's reduced-motion preference.

## Run the web app

Requirements: Node.js 20.9 or newer and npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Add the Supabase project URL and public anon/publishable key to `.env.local` before using an auth or data client. The opening page can render without Supabase values. `SUPABASE_SERVICE_ROLE_KEY` is server-only and must never be imported into browser code.

## Install on a phone

Basera includes a web app manifest and home-screen icons so the site can open in its own app window. Visit the deployed site over HTTPS on your phone. In Android Chrome, use **Install app** when it appears. On iPhone or iPad, open the site in Safari, tap **Share**, then choose **Add to Home Screen**. The install action is shown on supported browsers; iOS displays the Safari steps directly.

## Local database

Requirements: Docker and the Supabase CLI dependency installed by npm.

```bash
npm run db:start
npx supabase status -o env
npm run db:reset
```

`db:reset` recreates the **local** database, applies every migration and runs `supabase/seed.sql`. It discards local database changes that have not been saved as migrations. Do not add `--linked` to this command. The migrations in this first PR have not been applied to a hosted Supabase project; review them before any remote database change.

To refresh TypeScript database types after the local schema is running:

```bash
npx supabase gen types typescript --local > lib/supabase/database.types.ts
```

The seed contains only shared reference data: four packages and eight Multan areas. It does not invent user accounts, dealer identities or property listings. Demo listings can be added as explicitly synthetic fixtures when the first browsing flow is built.

## Data and access design

The schema covers profiles, dealers, packages, subscriptions, monthly usage, payments, Multan areas, listings and photos, saved homes, visit slots and bookings, enquiries, reports, and view counts. SQL functions own the actions that must be atomic, including publishing within package limits, reserving one visit slot, approving a payment and counting one listing view per browser session key.

Row Level Security is enabled for every application table. Direct browser access is limited by role and row ownership; publishing, boosts, bookings and admin approvals use checked Postgres functions. Public listing data is projected through `active_listings`. Exact street addresses and captured photo coordinates are kept in owner/admin-only tables, separate from public listing and photo queries.

Admin access is not self-service. An existing trusted administrator must assign the first admin role through a controlled database operation after the hosted project is created. Do not expose the service-role key to a browser to work around this.

## Vercel and hosted Supabase setup

This codebase is Vercel-compatible, and the private GitHub repository can be imported into a Vercel project. The Vercel project and hosted Supabase database still need to be created and linked in the owner’s accounts. Set the two public Supabase variables in Vercel for Preview and Production, keep the service-role key server-only, and review/apply migrations only after the SQL has been approved. No custom domain is configured here.

## Build sequence

1. Project shell and database foundation.
2. Email/Google sign-in, role selection and dealer onboarding.
3. Shared mobile-first design system.
4. Public search and property details.
5. Tenant saves, enquiries and visit booking.
6. Dealer listings, packages and admin review.
7. Launch checks for privacy, accessibility, performance and real phone browsers.
