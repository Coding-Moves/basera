# Supabase Auth setup

Basera uses Supabase Auth with email and password. Email confirmation is enabled; after confirmation, new users choose renter or owner/dealer. OAuth and phone sign-in are not part of this release.

## Confirmation email

The production **Confirm sign up** template is configured in the Basera Supabase project. The source is [`supabase/email-templates/confirm-sign-up.html`](../supabase/email-templates/confirm-sign-up.html). It uses the Basera app mark, short human-written copy, one clear confirmation button, a plain-link fallback, and the footer “A Coding Moves product · Made for Multan.” The confirmation link uses Supabase’s `{{ .ConfirmationURL }}` variable.

## SMTP

Custom SMTP is enabled with the Gmail SMTP host (`smtp.gmail.com`, port 465) and a sender identity configured in the Supabase dashboard. The Gmail app password stays only in Supabase and is not stored in this repository. Supabase’s dashboard warned that Gmail is a personal mail provider and delivery may be affected; use this for early testing and monitor delivery before public launch. A dedicated transactional sender can be selected later.

### Troubleshoot Gmail authentication failures

If sign-up or **Resend confirmation email** fails, check **Supabase → Logs → Auth Logs** for the matching request. A Gmail response such as `535 5.7.8 Username and Password not accepted` means Gmail rejected SMTP authentication; it is not an email-template or callback-URL error.

1. Set the SMTP username to the full Gmail address used to authenticate.
2. Use a Google [App Password](https://support.google.com/mail/answer/185833) as the SMTP password, not the account's regular password. If Auth Logs show `534 5.7.9 Application-specific password required`, Gmail requires an App Password for this connection. Google requires 2-Step Verification to create one, and revokes App Passwords after an account password change.
3. In **Supabase → Authentication → Emails → SMTP Settings**, replace the stored password and save. Keep the SMTP host as `smtp.gmail.com` and use port `465` for SSL or `587` for STARTTLS.
4. After saving, check **Authentication → Users** for the account. The app's resend notice is conditional; it does not confirm that a pending account exists or that a message was delivered. If no unconfirmed user exists, submit sign-up again. Use **Resend confirmation email** only for an existing unconfirmed account, then verify delivery in a mailbox you control. Check Auth Logs again if signup or resend still reports an error.

Never put the Gmail password or App Password in application code, environment files, logs, screenshots, or pull requests. If Google does not offer App Passwords for the account, use a transactional SMTP provider instead.

## Callback URLs

Supabase **Authentication → URL Configuration** uses `https://basera-rho.vercel.app` as the Site URL. Its callback allowlist contains:

- `https://basera-rho.vercel.app/auth/callback`
- `https://basera-git-*-startups9.vercel.app/auth/callback` for Vercel previews
- `http://localhost:3000/auth/callback` for local development

When a custom Basera website domain is ready, update the Site URL and add that exact callback URL. Update the email logo URL in both the Supabase template and this source file if the stable Vercel asset URL changes.
