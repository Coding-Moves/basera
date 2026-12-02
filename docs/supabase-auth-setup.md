# Supabase Auth setup

Basera uses Supabase Auth with email and password. Email confirmation is enabled; after confirmation, new users choose renter or owner/dealer. OAuth and phone sign-in are not part of this release.

## Confirmation email

The production **Confirm sign up** template is configured in the Basera Supabase project. The source is [`supabase/email-templates/confirm-sign-up.html`](../supabase/email-templates/confirm-sign-up.html). It uses the Basera app mark, short human-written copy, one clear confirmation button, a plain-link fallback, and the footer “A Coding Moves product · Made for Multan.” The confirmation link uses Supabase’s `{{ .ConfirmationURL }}` variable.

## SMTP

Custom SMTP is enabled with the Gmail SMTP host (`smtp.gmail.com`, port 465) and a sender identity configured in the Supabase dashboard. The Gmail app password stays only in Supabase and is not stored in this repository. Supabase’s dashboard warned that Gmail is a personal mail provider and delivery may be affected; use this for early testing and monitor delivery before public launch. A dedicated transactional sender can be selected later.

## Callback URLs

Supabase **Authentication → URL Configuration** uses `https://basera-rho.vercel.app` as the Site URL. Its callback allowlist contains:

- `https://basera-rho.vercel.app/auth/callback`
- `https://basera-git-*-startups9.vercel.app/auth/callback` for Vercel previews
- `http://localhost:3000/auth/callback` for local development

When a custom Basera website domain is ready, update the Site URL and add that exact callback URL. Update the email logo URL in both the Supabase template and this source file if the stable Vercel asset URL changes.
