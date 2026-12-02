"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AuthForm({ nextPath = "/", confirmationError = false }: { nextPath?: string; confirmationError?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState(confirmationError ? "That confirmation link is invalid or expired. Sign in and request a new confirmation email." : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

    if (mode === "signup") {
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim() }, emailRedirectTo: redirectTo },
      });
      setBusy(false);
      if (authError) return setError(authError.message);
      if (!data.session) return setMessage("Check your email for a confirmation link. After confirming, choose whether you are looking for a home or listing one.");
      router.replace("/welcome");
      router.refresh();
      return;
    }

    const { data: signedIn, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (authError) return setError(authError.message);
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", signedIn.user.id).maybeSingle();
    router.replace(profile?.role ? (nextPath === "/" ? "/welcome" : nextPath) : "/welcome");
    router.refresh();
  }

  return (
    <section className="w-full max-w-md rounded-3xl border border-line bg-white p-6 shadow-[0_18px_55px_rgba(20,32,28,0.08)] sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Your Basera account</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
      <p className="mt-2 text-sm leading-6 text-muted">Sign in securely with your email and password. No phone code or social sign-in is needed.</p>
      <form className="mt-7 space-y-4" onSubmit={submit}>
        {mode === "signup" ? <label className="block text-sm font-semibold">Full name<input autoComplete="name" className="form-input mt-2" maxLength={120} onChange={(event) => setFullName(event.target.value)} required value={fullName} /></label> : null}
        <label className="block text-sm font-semibold">Email<input autoComplete="email" className="form-input mt-2" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
        <label className="block text-sm font-semibold">Password<input autoComplete={mode === "signin" ? "current-password" : "new-password"} className="form-input mt-2" minLength={8} onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
        {error ? <p aria-live="polite" className="rounded-xl bg-red-50 p-3 text-sm text-danger">{error}</p> : null}
        {message ? <p aria-live="polite" className="rounded-xl bg-brand-light p-3 text-sm leading-6 text-brand-dark">{message}</p> : null}
        <button className="w-full rounded-xl bg-brand px-4 py-3 font-bold text-white transition hover:opacity-90 disabled:opacity-60" disabled={busy} type="submit">{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">{mode === "signin" ? "New to Basera?" : "Already have an account?"}{" "}<button className="font-bold text-brand-dark underline underline-offset-4" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setMessage(""); }} type="button">{mode === "signin" ? "Create an account" : "Sign in"}</button></p>
      <p className="mt-5 text-center text-xs text-muted"><Link className="underline underline-offset-2" href="/">Back to home</Link></p>
    </section>
  );
}
