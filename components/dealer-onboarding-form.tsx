"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { FormSelect } from "@/components/form-select";

export function DealerOnboardingForm() {
  const router = useRouter();
  const [kind, setKind] = useState<"owner" | "dealer" | "agency">("owner");
  const [businessName, setBusinessName] = useState("");
  const [about, setAbout] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { error: saveError } = await createClient().rpc("create_dealer_profile", {
        p_business_name: businessName.trim(),
        p_kind: kind,
        p_about: about.trim() || undefined,
      });
      if (saveError) {
        setError(saveError.message);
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
    <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Profile details</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight">Set up your profile</h2><p className="mt-2 text-sm leading-6 text-muted">You can edit these details later from your dashboard.</p></div>
    <FormSelect id="dealer-kind" label="Lister profile" name="kind" onChange={(value) => setKind(value as "owner" | "dealer" | "agency")} options={[{ value: "owner", label: "Property owner" }, { value: "dealer", label: "Property dealer / manager" }, { value: "agency", label: "Agency" }]} value={kind} />
    <label className="block text-sm font-semibold">Name shown on your profile<input autoComplete="organization" className="form-input mt-2" maxLength={160} minLength={2} onChange={(event) => setBusinessName(event.target.value)} placeholder="Your name or agency" required value={businessName} /></label>
    <label className="block text-sm font-semibold">Short introduction <span className="font-normal text-muted">(optional)</span><textarea className="form-input mt-2" maxLength={2000} onChange={(event) => setAbout(event.target.value)} placeholder="Tell renters a little about your experience." value={about} /></label>
    <div className="rounded-2xl border border-brand/10 bg-brand-light p-4 text-sm leading-6 text-brand-dark">Owner, dealer and agency profiles are reviewed before listings can go public. You can prepare private drafts while approval is pending. Agency team seats follow the active package.</div>
    {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
    <button className="w-full rounded-xl bg-brand px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60 sm:w-auto" disabled={busy}>{busy ? "Saving profile…" : "Create lister profile"}</button>
  </form>;
}
