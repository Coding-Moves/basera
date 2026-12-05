"use client";

import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const EMAIL_PATTERN = /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}$/i;
const EMAIL_HELP = "Enter a complete email address, such as name@gmail.com or name@yahoo.com.";

function emailValidationMessage(value: string) {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  if (email.length > 254) return "Email addresses must be 254 characters or fewer.";
  return EMAIL_PATTERN.test(email) ? "" : EMAIL_HELP;
}

function friendlyAuthError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("email not confirmed") || normalized.includes("email_not_confirmed")) {
    return "This email address still needs confirmation. Use the button below to request a fresh link.";
  }
  if (normalized.includes("error sending confirmation email") || normalized.includes("failed to send confirmation")) {
    return "Supabase could not send the confirmation email. The project’s SMTP sender needs attention. Try signing in if you already have an account, or request a new link after email delivery is fixed.";
  }
  if (normalized.includes("invalid login credentials")) {
    return "That email and password do not match. Check them and try again.";
  }
  if (normalized.includes("rate limit")) {
    return "Too many attempts in a short time. Wait a little, then try again.";
  }
  return message;
}

export function AuthForm({ nextPath = "/", confirmationError = false }: { nextPath?: string; confirmationError?: boolean }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState(confirmationError ? "That confirmation link is invalid or expired. Sign in and request a new one." : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [canResend, setCanResend] = useState(confirmationError);
  const [showPassword, setShowPassword] = useState(false);

  function confirmationRedirect() {
    const callback = new URL("/auth/callback", window.location.origin);
    if (nextPath !== "/") callback.searchParams.set("next", nextPath);
    return callback.toString();
  }

  function continueToWorkspace() {
    const destination = new URLSearchParams();
    if (nextPath !== "/") destination.set("next", nextPath);
    window.location.assign(`/auth/destination${destination.size ? `?${destination}` : ""}`);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const emailError = emailValidationMessage(email);
    if (emailError) {
      setError(emailError);
      return;
    }
    if (mode === "signup" && fullName.trim().length < 2) {
      setError("Enter your full name using at least 2 characters.");
      return;
    }
    setError("");
    setMessage("");
    setCanResend(false);
    setBusy(true);

    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() }, emailRedirectTo: confirmationRedirect() },
        });
        if (authError) {
          const needsEmail = /confirmation email|email not confirmed/i.test(authError.message);
          setCanResend(needsEmail);
          setError(friendlyAuthError(authError.message));
          return;
        }
        if (!data.session) {
          setCanResend(true);
          setMessage("Your account is ready for email confirmation. Check your inbox and spam folder for the link.");
          return;
        }
        continueToWorkspace();
        return;
      }

      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) {
        const needsEmail = /email not confirmed|email_not_confirmed/i.test(authError.message);
        setCanResend(needsEmail);
        setError(friendlyAuthError(authError.message));
        return;
      }
      continueToWorkspace();
    } catch {
      setError("We could not reach Basera right now. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    const emailError = emailValidationMessage(email);
    if (emailError) {
      setError(emailError);
      return;
    }
    setError("");
    setMessage("");
    setResending(true);
    try {
      const { error: resendError } = await createClient().auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: confirmationRedirect() },
      });
      if (resendError) {
        setError(friendlyAuthError(resendError.message));
        return;
      }
      setMessage("If this email has an unconfirmed account, a fresh link is on its way. Check your inbox and spam folder.");
    } catch {
      setError("We could not reach the email service. Try again in a moment.");
    } finally {
      setResending(false);
    }
  }

  return <section aria-labelledby="auth-title">
    <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Your Basera account</p>
    <h1 className="mt-3 text-3xl font-extrabold tracking-tight" id="auth-title">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
    <p className="mt-2 text-sm leading-6 text-muted">{mode === "signin" ? "Sign in with the email and password you used to join." : "Create one account to find a home or list a property."}</p>
    <form className="mt-7 space-y-5" onSubmit={submit}>
      {mode === "signup" ? <label className="block text-sm font-semibold">Full name<input autoComplete="name" className="form-input mt-2" maxLength={120} minLength={2} onChange={(event) => setFullName(event.target.value)} placeholder="Your full name" required value={fullName} /></label> : null}
      <label className="block text-sm font-semibold">Email address<input aria-describedby="auth-email-help" aria-invalid={Boolean(email && emailValidationMessage(email)) || undefined} autoComplete="email" className="form-input mt-2" maxLength={254} onChange={(event) => { setEmail(event.target.value); event.currentTarget.setCustomValidity(emailValidationMessage(event.currentTarget.value)); }} pattern={EMAIL_PATTERN.source} placeholder="name@gmail.com" required title={EMAIL_HELP} type="email" value={email} /><span className="mt-1 block text-xs font-normal text-muted" id="auth-email-help">Use a complete address, such as name@gmail.com or name@yahoo.com.</span></label>
      <label className="block text-sm font-semibold">Password<span className="relative mt-2 block"><input autoComplete={mode === "signin" ? "current-password" : "new-password"} className="form-input pr-12" maxLength={256} minLength={8} onChange={(event) => setPassword(event.target.value)} required type={showPassword ? "text" : "password"} value={password} /><button aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-2 grid w-11 place-items-center rounded-lg text-muted transition hover:bg-brand-light hover:text-brand-dark" onClick={() => setShowPassword(!showPassword)} type="button">{showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}</button></span></label>
      {error ? <p aria-live="polite" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
      {message ? <p aria-live="polite" className="rounded-xl border border-brand/10 bg-brand-light p-3 text-sm leading-6 text-brand-dark" role="status">{message}</p> : null}
      {canResend ? <button className="w-full rounded-xl border border-brand/20 px-4 py-3 text-sm font-bold text-brand-dark transition hover:bg-brand-light disabled:opacity-60" disabled={resending} onClick={resendConfirmation} type="button">{resending ? "Sending link…" : "Resend confirmation email"}</button> : null}
      <button className="w-full rounded-xl bg-brand px-4 py-3.5 font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60" disabled={busy} type="submit">{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
    </form>
    <p className="mt-6 text-center text-sm text-muted">{mode === "signin" ? "New to Basera?" : "Already have an account?"}{" "}<button className="inline-flex min-h-11 items-center px-1 font-bold text-brand-dark underline decoration-brand/30 underline-offset-4 hover:decoration-brand" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setMessage(""); setCanResend(false); }} type="button">{mode === "signin" ? "Create an account" : "Sign in"}</button></p>
    <p className="mt-5 text-center text-xs text-muted"><Link className="inline-flex min-h-11 items-center justify-center px-2 underline underline-offset-2" href="/search">Browse homes without an account</Link></p>
  </section>;
}
