"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ResendConfirmationButton({ nextPath = "/welcome" }: { nextPath?: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function resend() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const supabase = createClient();
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user?.email) {
        setError("Your session expired. Sign in again and request a new link.");
        return;
      }
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: resendError } = await supabase.auth.resend({ type: "signup", email: data.user.email, options: { emailRedirectTo } });
      if (resendError) {
        setError(/confirmation email|email/i.test(resendError.message)
          ? "Supabase could not send the confirmation email. The project SMTP sender needs attention."
          : resendError.message);
        return;
      }
      setMessage("A fresh confirmation link is on its way. Check your inbox and spam folder.");
    } catch {
      setError("We could not reach the email service. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="mt-4">
    <button className="rounded-xl border border-brand/20 bg-white px-4 py-2.5 text-sm font-bold text-brand-dark transition hover:bg-brand-light disabled:cursor-wait disabled:opacity-60" disabled={busy} onClick={resend} type="button">{busy ? "Sending link…" : "Resend confirmation email"}</button>
    {message ? <p aria-live="polite" className="mt-3 text-sm leading-6 text-brand-dark" role="status">{message}</p> : null}
    {error ? <p aria-live="polite" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
  </div>;
}
