# Basera

Basera is a mobile-first rental home marketplace for Multan, Pakistan. It uses Next.js and Supabase Postgres, Auth, Storage and Realtime; there is no separate Express or MySQL service.

## Current app flows

- People create accounts with email and password, confirm their email, then choose **looking for a home** or **owner/dealer**.
- Renters browse active homes, save listings, send a call request with a phone number they explicitly share, report a listing, book available viewing times and track visit requests.
- Owners/dealers complete a profile, add private listing drafts with 4–12 photos, create viewing slots and see incoming requests. An approved profile is required to publish.
- Admins can approve or suspend owner/dealer profiles. The first admin must be bootstrapped by a trusted operator in Supabase.
- The UI subscribes to listing, enquiry, visit and visit-slot changes. The realtime publication and restricted contact-visibility migrations in this PR must be applied to the hosted database before those subscriptions work there.

Package payments and plan selection are not yet built. The seeded Starter package currently allows one active listing. The private street address is kept separate from public listing data. A renter’s phone is visible to the owner/dealer only after the renter submits a call request or books a visit.

The project documentation is available in the in-app [Docs section](/docs). The supplied [MVP overview PDF](public/docs/Basera-Project-Overview.pdf) describes planned features and package prices; it is not a statement that every proposal is implemented.

## Install on a phone

Basera is an installable web app. Open the HTTPS site on your phone; Android Chrome offers **Install app** when supported. On iPhone or iPad, open the site in Safari, tap **Share**, then choose **Add to Home Screen**.

## Tech stack and repository map

- **Web app:** Next.js 15 App Router, React, TypeScript and Tailwind CSS.
- **Data and identity:** Supabase Postgres, email/password Auth, Storage and Realtime.
- **Hosting:** Vercel.
- **Payments:** manual JazzCash/Easypaisa receipt review remains planned; there is no payment gateway or checkout yet.
- **Launch area:** Multan only. Phone OTP and social sign-in are not used.

```text
app/                         Routes, docs and global styles
components/                  Auth, renter, owner and realtime UI
lib/supabase/                Browser, server, middleware clients and database types
supabase/migrations/         Versioned schema, policies and workflows
supabase/email-templates/    Source for the branded signup email
supabase/seed.sql            Packages and Multan areas
```

## Run the web app

Requirements: Node.js 20.9 or newer and npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local` before trying auth or data flows. The public landing page and configuration states can render without them. The anon key is intended for browser use and is constrained by RLS. Never expose `SUPABASE_SERVICE_ROLE_KEY` in browser code.

## Database development

Requirements: Docker and the Supabase CLI included in the npm dependencies.

```bash
npm run db:start
npx supabase status -o env
npm run db:reset
```

`db:reset` recreates the **local** database, applies every migration and runs `supabase/seed.sql`. It removes local database changes that have not been saved as migrations. Do not add `--linked` to the command. Do not use the CLI to target the hosted project from an account that is not authorized for that project.

Database types are maintained in `lib/supabase/database.types.ts`; with the local schema running, regenerate them with:

```bash
npm run db:types
```

The seed contains only four packages and eight Multan areas. It does not invent user accounts, dealer identities or property listings.

## Hosted services

The hosted Supabase project already has the base schema, seed data and row-level security. This PR adds migrations for realtime subscriptions and narrowly scoped renter contact visibility. Those migrations are not live until they are applied to the hosted project after PR review.

The Supabase project uses email confirmation and a branded signup email. Custom SMTP is configured with a Gmail sender in the Supabase dashboard; its app password is stored only there. Supabase displayed a warning that a personal mail provider may have weaker deliverability. Check the Auth logs and test confirmation with a mailbox you control before public signup.

Supabase Auth’s Site URL is `https://basera-rho.vercel.app`; callback allowlist entries cover that production URL, Vercel previews and localhost. A custom Basera website domain is not configured yet. See [`docs/supabase-auth-setup.md`](docs/supabase-auth-setup.md) for the current values and the later domain update.

The Vercel project has the public Supabase URL and anon key configured for Production. Preview environment variables still need to be added before preview deployments can run Supabase-backed flows. No service-role value belongs in Vercel’s browser environment.

## Access design

Row-level security applies to every application table. Public queries use the `active_listings` view; exact street addresses and photo capture coordinates stay in owner/admin-only tables. Atomic database functions handle role selection, dealer onboarding, listing publishing, visit booking, visit responses, approvals and view counting. Contact phone access is limited to the owner/dealer connected to a renter’s enquiry after the renter explicitly shares it.

## Validation

The repository includes CI for lint, TypeScript and production build. Run the relevant checks before opening or updating a PR:

```bash
npm run lint
npm run typecheck
npm run build
```

For browser QA, run `browser-use --doctor` first. Use local or Vercel Preview data only; do not run automated tests against real user data.
