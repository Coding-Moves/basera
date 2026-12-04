"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function DealerOnboardingForm({
  initialPhone = "",
}: {
  initialPhone?: string;
}) {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState(initialPhone);
  const [about, setAbout] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const normalizedPhone = phone.trim();
    const phoneDigits = normalizedPhone.replace(/\D/g, "");
    if (!/^[+\d\s().-]+$/.test(normalizedPhone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
      setError("Enter a valid phone number, including your country code if needed.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setError("Your session has expired. Sign in again and retry.");
        return;
      }
      const { error: createError } = await supabase.rpc("create_dealer_profile", {
        p_business_name: businessName.trim(),
        p_kind: "owner",
        p_phone: normalizedPhone,
        p_verification_document_path: null,
        p_about: about.trim() || null,
      });
      if (createError) {
        setError("We could not save your profile. Check the details and try again.");
        return;
      }
      router.replace("/dealer");
      router.refresh();
    } catch {
      setError("We could not save your profile. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="space-y-6 rounded-3xl border border-line bg-white p-6 shadow-[0_20px_60px_rgba(23,43,53,0.07)] sm:p-8" onSubmit={submit}>
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Profile details</p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Create your owner profile</h2>
      <p className="mt-2 text-sm leading-6 text-muted">Set up your contact details once. You can publish a home as soon as its information and photos are ready.</p>
    </div>
    <label className="block text-sm font-semibold">Your name<input autoComplete="name" className="form-input mt-2" maxLength={160} minLength={2} onChange={(event) => setBusinessName(event.target.value)} placeholder="Name renters will see" required value={businessName} /></label>
    <label className="block text-sm font-semibold">Short introduction <span className="font-normal text-muted">(optional)</span><textarea className="form-input mt-2" maxLength={2000} onChange={(event) => setAbout(event.target.value)} placeholder="Tell renters a little about your home." value={about} /></label>
    <label className="block text-sm font-semibold">Contact phone<input autoComplete="tel" className="form-input mt-2" inputMode="tel" maxLength={32} onChange={(event) => setPhone(event.target.value)} placeholder="+92 300 1234567" required type="tel" value={phone} /></label>
    <p className="rounded-2xl border border-brand/10 bg-brand-light p-4 text-sm leading-6 text-brand-dark">No staff review is needed to start listing. Your phone is shared with a renter when you respond to their contact or visit request.</p>
    {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
    <button className="w-full rounded-xl bg-brand px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60 sm:w-auto" disabled={busy}>{busy ? "Creating your profile…" : "Create profile and continue"}</button>
  </form>;
}
