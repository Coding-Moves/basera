# Basera

Basera is a mobile-first rental home marketplace for Multan, Pakistan. It uses Next.js and Supabase Postgres, Auth, Storage and Realtime; there is no separate Express or MySQL service.

## Current app flows

- People create accounts with email and password and confirm their email. There is no forced role picker: new accounts start as simple renters (P0); people who list homes can choose a homeowner (P1) or property dealer (P2) profile later.
- Renters browse active homes, save listings, send a call request with a phone number they explicitly share, report a listing, book available viewing times and track visit requests.
- Homeowners and property dealers can create one public profile with a full name, contact phone, profile name, a 20-character introduction, and a private CNIC document. The uploader accepts front/back images or a two-page PDF. Local OCR checks the sides, image clarity, CNIC number format, and duplicate use before Basera shows its CNIC document-check badge. The images and extracted personal details stay private; the public profile exposes only the badge. Listers manage homes with 4–12 photos, viewing slots, and renter requests.
- Admins can manage payment workflows and suspend profiles when needed. The first admin must be bootstrapped by a trusted operator in Supabase.
- The UI subscribes to listing, enquiry, visit and visit-slot changes. Realtime subscriptions and contact visibility are controlled by the hosted database migrations and row-level security.

Package payments and plan selection are not yet built. The free Starter package allows up to five active listings. The private street address is kept separate from public listing data. A renter’s phone is visible to the owner/dealer only after the renter submits a call request or books a visit.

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

CNIC document checks run on the Node.js server with `sharp`, `pdf-to-img`, and Tesseract.js. English OCR data is bundled in the app; CNIC images are not sent to a hosted OCR or language-model API. Set `CNIC_FINGERPRINT_SECRET` to a random value of at least 32 characters (`openssl rand -hex 32`) in local and deployment secrets. The server uses it to create a unique HMAC fingerprint for duplicate checks. Environments connected to the same database must use the same secret so a CNIC cannot produce different fingerprints across environments. `CNIC_MIN_LAPLACIAN_VARIANCE` can tune blur detection; calibrate it with representative, consented CNIC samples before production. These automated checks do not contact NADRA or perform biometric matching.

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

The hosted Supabase project is already created and seeded. At the last check it contained four package rows and eight Multan areas, with row-level security enabled on the core tables. The private `verification-docs` bucket holds original uploads only during processing, then stores normalized private sides and the cropped portrait. CNIC values, OCR fields, and HMAC fingerprints are readable only by the account owner and authorized admins; only the boolean document-check badge is exposed on an approved public lister profile.

The Supabase project uses email confirmation and a branded signup email. Custom SMTP is configured with a Gmail sender in the Supabase dashboard; its app password is stored only there. Supabase displayed a warning that a personal mail provider may have weaker deliverability. Check the Auth logs and test confirmation with a mailbox you control before public signup.

Supabase Auth’s Site URL is `https://basera-rho.vercel.app`; callback allowlist entries cover that production URL, Vercel previews and localhost. A custom Basera website domain is not configured yet. See [`docs/supabase-auth-setup.md`](docs/supabase-auth-setup.md) for the current values and the later domain update.

The app uses the public Supabase URL and anon key for normal requests. In Vercel’s Startups9 project, the Preview environment has branch-scoped values for `feat/basera-first-issues-auth-dashboard`; the public URL and anon key are also present in Production. `SUPABASE_SERVICE_ROLE_KEY` is stored as a Secret in Production and for this PR’s Preview branch only. Vercel redeploys of the current Production build and this PR Preview completed successfully after the change. Keep the key server-only; never expose it through a `NEXT_PUBLIC_` variable or browser code. The hosted Supabase project has database SSL enforcement enabled and is in Tokyo (`ap-northeast-1`); the owner chose to keep it there for now. Moving it to Mumbai or Singapore requires a new project and a coordinated migration. The latest Security Advisor check showed remaining warnings, including leaked-password protection being unavailable on the Free plan and multiple-permissive-policy advisories. Review those findings before claiming a warning-free setup.

## Access design

Row-level security applies to every application table. Public queries use the `active_listings` view and approved lister profile fields; exact street addresses, photo capture coordinates, CNIC data, and CNIC images stay private. A server-only database function atomically saves checked documents and rejects duplicate CNIC fingerprints. Listing publishing requires a completed document check. Other atomic database functions handle lister onboarding, listing updates, visit booking, visit responses, approvals, and view counting. Contact phone access is limited to the lister connected to a renter’s enquiry after the renter explicitly shares it. Public lister profiles show only a profile name, introduction, active rental homes, and the CNIC document-check badge.

## Validation

The repository includes CI for lint, TypeScript and production build. Run the relevant checks before opening or updating a PR:

```bash
npm run lint
npm run typecheck
npm run build
```

For browser QA, run `browser-use --doctor` first. Use local or Vercel Preview data only; do not run automated tests against real user data.
