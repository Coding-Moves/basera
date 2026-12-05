# Basera

Basera is a mobile-first rental home marketplace for Multan, Pakistan. It uses Next.js and Supabase Postgres, Auth, Storage and Realtime; there is no separate Express or MySQL service.

## Current app flows

- People create accounts with email and password and confirm their email. There is no forced role picker: new accounts start as simple renters (P0); people who list homes can choose a homeowner (P1) or property dealer (P2) profile later.
- Renters browse active homes, save listings, send a call request with a phone number they explicitly share, report a listing, book available viewing times and track visit requests.
- Homeowners and property dealers can create one public profile with a full name, contact phone, profile name, a 20-character introduction, and a private CNIC photo. Profiles require a CNIC image; public pages never expose the image or its storage path. Listers complete these details before publishing, without staff review, and manage homes with 4–12 photos, viewing slots, and renter requests.
- Admins can manage payment workflows and suspend profiles when needed. The first admin must be bootstrapped by a trusted operator in Supabase.
- The UI subscribes to listing, enquiry, visit and visit-slot changes. Realtime subscriptions and contact visibility are controlled by the hosted database migrations and row-level security.

Package payments and plan selection are not yet built. The Starter package allows one active listing. Proposed package prices and caps are shown from one shared UI definition. The private street address is kept separate from public listing data. A renter’s phone is visible to the owner/dealer only after the renter submits a call request or books a visit.

Area tiles use clearly illustrated placeholders at `public/images/areas/area-<slug>.jpg`; they are not photos of these neighborhoods. Replace them with these real, landscape neighborhood photos when available (street or outdoor neighborhood views only, no home interiors):

- `area-bosan-road.jpg` — a recognizable Bosan Road residential streetscape.
- `area-cantt.jpg` — a tree-lined Cantt street or neighborhood exterior.
- `area-gulgasht.jpg` — a Gulgasht residential or mixed-use streetscape.
- `area-dha.jpg` — a DHA residential street or neighborhood exterior.
- `area-model-town.jpg` — a Model Town residential streetscape.
- `area-wapda-town.jpg` — a Wapda Town residential street.
- `area-near-nfc-iet.jpg` — a neighborhood street near NFC IET.
- `area-shah-rukn-e-alam.jpg` — a Shah Rukn-e-Alam residential streetscape.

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

Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local` before trying auth or data flows. The public landing page and configuration states can render without them. Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS website origin for metadata, `robots.txt`, and the sitemap. Preview and `.vercel.app` origins remain noindex until a verified custom domain is configured. Configure `NEXT_PUBLIC_SUPPORT_EMAIL` to a monitored address before publishing the policy pages. The anon key is intended for browser use and is constrained by RLS. Never expose `SUPABASE_SERVICE_ROLE_KEY` in browser code.

Sentry error, performance, and diagnostic logging are optional until a Sentry project is configured. Set `NEXT_PUBLIC_SENTRY_DSN` for runtime events; set `SENTRY_ORG`, `SENTRY_PROJECT`, and the secret `SENTRY_AUTH_TOKEN` in the deployment build environment to upload source maps. The SDK omits user context, cookies, request bodies, headers, and URL query values. Exception messages and stack traces are still sent and may contain values if application code embeds them. Keep the auth token out of source control.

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

The hosted Supabase project is already created and seeded. At the last check it contained four package rows and eight Multan areas, with row-level security enabled on the core tables. The current lister onboarding does not require identity documents or staff approval. The private verification bucket and records from earlier versions remain private and are not part of the current signup flow.

The Supabase project uses email confirmation and a branded signup email. Custom SMTP is configured with a Gmail sender in the Supabase dashboard; its app password is stored only there. Supabase displayed a warning that a personal mail provider may have weaker deliverability. Check the Auth logs and test confirmation with a mailbox you control before public signup.

Supabase Auth’s Site URL is `https://basera-rho.vercel.app`; callback allowlist entries cover that production URL, Vercel previews and localhost. A custom Basera website domain is not configured yet. See [`docs/supabase-auth-setup.md`](docs/supabase-auth-setup.md) for the current values and the later domain update.

The app uses the public Supabase URL and anon key for normal requests. In Vercel’s Startups9 project, the Preview environment has branch-scoped values for `feat/basera-first-issues-auth-dashboard`; the public URL and anon key are also present in Production. `SUPABASE_SERVICE_ROLE_KEY` is stored as a Secret in Production and for this PR’s Preview branch only. Vercel redeploys of the current Production build and this PR Preview completed successfully after the change. Keep the key server-only; never expose it through a `NEXT_PUBLIC_` variable or browser code. The hosted Supabase project has database SSL enforcement enabled and is in Tokyo (`ap-northeast-1`); the owner chose to keep it there for now. Moving it to Mumbai or Singapore requires a new project and a coordinated migration. The latest Security Advisor check showed remaining warnings, including leaked-password protection being unavailable on the Free plan and multiple-permissive-policy advisories. Review those findings before claiming a warning-free setup.

## Access design

Row-level security applies to every application table. Public queries use the `active_listings` view and approved lister profile fields; exact street addresses, photo capture coordinates, CNIC verification state, and CNIC images stay private. Atomic database functions handle lister onboarding, profile verification uploads, listing publishing, visit booking, visit responses, approvals, and view counting. Contact phone access is limited to the lister connected to a renter’s enquiry after the renter explicitly shares it. Public lister profiles show only a profile name, introduction, and active rental homes.

## Launch polish

The app includes global loading, not-found, and error screens; public-page metadata and sitemap routes; privacy and terms pages; and optional Sentry instrumentation. These code changes do not configure a custom domain, enable hosted database backups, create a Sentry project, or provide a support mailbox. Verify those hosted-service settings before public launch. Supabase database backups do not include Storage objects, so listing and verification-file recovery needs a separate plan.

## Validation

The repository includes CI for lint, TypeScript and production build. Run the relevant checks before opening or updating a PR:

```bash
npm run lint
npm run typecheck
npm run build
```

For browser QA, run `browser-use --doctor` first. Use local or Vercel Preview data only; do not run automated tests against real user data.
