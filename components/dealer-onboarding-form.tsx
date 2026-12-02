"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function DealerOnboardingForm() {
  const router = useRouter();
  const [kind, setKind] = useState<"owner" | "dealer">("owner");
  const [businessName, setBusinessName] = useState("");
  const [about, setAbout] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { error: saveError } = await createClient().rpc("create_dealer_profile", {
      p_business_name: businessName.trim(),
      p_kind: kind,
      p_about: about.trim() || null,
    });
    setBusy(false);
    if (saveError) return setError(saveError.message);
    router.replace("/dealer");
    router.refresh();
  }

  return <form className="mt-7 max-w-xl space-y-5 rounded-3xl border border-line bg-white p-6 shadow-sm" onSubmit={submit}>
    <label className="block text-sm font-semibold">I am a
      <select className="form-input mt-2" onChange={(event) => setKind(event.target.value as "owner" | "dealer")} value={kind}>
        <option value="owner">Property owner</option><option value="dealer">Property dealer / manager</option>
      </select>
    </label>
    <label className="block text-sm font-semibold">Name shown on your profile<input className="form-input mt-2" maxLength={160} minLength={2} onChange={(event) => setBusinessName(event.target.value)} required value={businessName} /></label>
    <label className="block text-sm font-semibold">A short introduction <span className="font-normal text-muted">(optional)</span><textarea className="form-input mt-2 min-h-28" maxLength={2000} onChange={(event) => setAbout(event.target.value)} value={about} /></label>
    <div className="rounded-2xl bg-brand-light p-4 text-sm leading-6 text-brand-dark">New owner and dealer profiles are reviewed before listings can go public. You can prepare draft listings while approval is pending.</div>
    {error ? <p className="text-sm text-danger" role="alert">{error}</p> : null}
    <button className="rounded-xl bg-brand px-5 py-3 font-bold text-white disabled:opacity-60" disabled={busy}>{busy ? "Saving profile…" : "Continue to my dashboard"}</button>
  </form>;
}
