"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BriefcaseBusiness, House } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CnicVerificationUploader } from "@/components/cnic-verification-uploader";
import { InternationalPhoneField } from "@/components/international-phone-field";
import { normalizePhoneNumber } from "@/lib/phone";
import type { CnicVerificationResult } from "@/lib/kyc/types";

type ListerKind = "owner" | "dealer";

export function DealerOnboardingForm({ initialFullName = "", initialPhone = "", initialVerification = null }: {
  initialFullName?: string;
  initialPhone?: string;
  initialVerification?: CnicVerificationResult | null;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<ListerKind>("owner");
  const [fullName, setFullName] = useState(initialFullName);
  const [profileName, setProfileName] = useState("");
  const [about, setAbout] = useState("");
  const [verifiedCnic, setVerifiedCnic] = useState<CnicVerificationResult | null>(initialVerification);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const cleanFullName = fullName.trim();
    const cleanProfileName = profileName.trim();
    const formData = new FormData(event.currentTarget);
    const normalizedPhone = normalizePhoneNumber(
      String(formData.get("phoneNationalNumber") ?? ""),
      String(formData.get("phoneCountry") ?? "PK"),
    );
    if (cleanFullName.length < 2 || cleanFullName.length > 120) {
      setError("Enter your full name using 2 to 120 characters.");
      return;
    }
    if (cleanProfileName.length < 2 || cleanProfileName.length > 160) {
      setError(kind === "owner" ? "Enter the name renters should see." : "Enter your business name.");
      return;
    }
    if (about.trim().length < 20 || about.trim().length > 2000) {
      setError("Add an introduction using 20 to 2,000 characters.");
      return;
    }
    if (!normalizedPhone) {
      setError("Enter a valid phone number for the selected country.");
      return;
    }
    if (!verifiedCnic) {
      setError("Complete the CNIC document checks before creating your property profile.");
      return;
    }

    setBusy(true);
    const supabase = createClient();
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setError("Your session has expired. Sign in again and retry.");
        return;
      }

      const { error: profileError } = await supabase.rpc("update_my_profile", {
        p_full_name: cleanFullName,
        p_phone: normalizedPhone,
        p_business_name: null,
        p_about: null,
      });
      if (profileError) {
        setError("We could not save your name and phone. Please check them and retry.");
        return;
      }

      const { error: createError } = await supabase.rpc("create_dealer_profile", {
        p_business_name: cleanProfileName,
        p_kind: kind,
        p_phone: normalizedPhone,
        p_verification_document_path: verifiedCnic.frontStoragePath,
        p_about: about.trim() || null,
      });
      if (createError) {
        setError(createError.message.includes("already has a lister profile")
          ? "This account already has a property profile. Open My listings to manage it."
          : "We could not finish your profile. Check the details and try again.");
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
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Choose your account type</p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Set up your property profile</h2>
      <p className="mt-2 text-sm leading-6 text-muted">Your account starts as a simple Basera account. Choose a property profile only if you plan to list homes.</p>
    </div>

    <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Property profile type">
      <button aria-pressed={kind === "owner"} className={`rounded-2xl border p-4 text-left transition ${kind === "owner" ? "border-brand bg-brand-light ring-2 ring-brand/15" : "border-line hover:border-brand/40"}`} onClick={() => setKind("owner")} type="button">
        <span className="flex items-center gap-2 font-bold"><House aria-hidden="true" size={18} /> P1 · Homeowner</span>
        <span className="mt-2 block text-sm leading-5 text-muted">For a home you own and want to rent out.</span>
      </button>
      <button aria-pressed={kind === "dealer"} className={`rounded-2xl border p-4 text-left transition ${kind === "dealer" ? "border-brand bg-brand-light ring-2 ring-brand/15" : "border-line hover:border-brand/40"}`} onClick={() => setKind("dealer")} type="button">
        <span className="flex items-center gap-2 font-bold"><BriefcaseBusiness aria-hidden="true" size={18} /> P2 · Property dealer</span>
        <span className="mt-2 block text-sm leading-5 text-muted">For a rental business managing homes for multiple owners.</span>
      </button>
    </div>
    <p className="rounded-xl bg-page px-4 py-3 text-sm text-muted">P0 · Simple account: browse, save homes, and request visits without creating a property profile.</p>

    <div className="grid gap-5 sm:grid-cols-2">
      <label className="block text-sm font-semibold" htmlFor="lister-full-name">Your full name<input autoComplete="name" className="form-input mt-2" id="lister-full-name" maxLength={120} minLength={2} onChange={(event) => setFullName(event.target.value)} placeholder="Your legal name" required value={fullName} /><span className="mt-1 block text-xs font-normal text-muted">{fullName.length}/120 characters · minimum 2</span></label>
      <InternationalPhoneField id="lister-phone" label="Contact phone" required value={initialPhone} />
    </div>
    <label className="block text-sm font-semibold" htmlFor="lister-profile-name">{kind === "owner" ? "Name renters will see" : "Business name"}<input className="form-input mt-2" id="lister-profile-name" maxLength={160} minLength={2} onChange={(event) => setProfileName(event.target.value)} placeholder={kind === "owner" ? "Your name or home profile name" : "Your rental business"} required value={profileName} /><span className="mt-1 block text-xs font-normal text-muted">{profileName.length}/160 characters · minimum 2</span></label>
    <label className="block text-sm font-semibold" htmlFor="lister-about">Short introduction<textarea className="form-input mt-2" id="lister-about" maxLength={2000} minLength={20} onChange={(event) => setAbout(event.target.value)} placeholder={kind === "owner" ? "Introduce yourself and the homes you manage." : "Describe your rental business and the homes you manage."} required value={about} /><span className="mt-1 block text-xs font-normal text-muted">{about.length}/2,000 characters · minimum 20</span></label>

    <CnicVerificationUploader initialResult={initialVerification} onVerified={setVerifiedCnic} />

    <div className="rounded-2xl border border-brand/10 bg-brand-light p-4 text-sm leading-6 text-brand-dark">Your homeowner or dealer profile includes contact details, a public profile page, and a private CNIC photo. Your phone number is shared only when you respond to a renter’s request.</div>
    {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
    <button className="w-full rounded-xl bg-brand px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60 sm:w-auto" disabled={busy || !verifiedCnic}>{busy ? "Saving your property profile…" : "Create verified profile and continue"}</button>
    <p className="text-center text-sm text-muted">Just looking for a home? <Link className="font-bold text-brand underline underline-offset-2" href="/search">Continue as a simple account</Link></p>
  </form>;
}
