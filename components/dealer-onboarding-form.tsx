"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BriefcaseBusiness, House, ShieldCheck } from "lucide-react";
import { getCnicFileError, makeCnicStoragePath } from "@/lib/cnic-document";
import { normalizePhoneNumber } from "@/lib/phone";
import { createClient } from "@/lib/supabase/client";
import { InternationalPhoneField } from "@/components/international-phone-field";

type ListerKind = "owner" | "dealer";

export function DealerOnboardingForm({ initialFullName = "", initialPhone = "" }: {
  initialFullName?: string;
  initialPhone?: string;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<ListerKind>("owner");
  const [fullName, setFullName] = useState(initialFullName);
  const [profileName, setProfileName] = useState("");
  const [about, setAbout] = useState("");
  const [cnicFile, setCnicFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const cleanFullName = fullName.trim();
    const cleanProfileName = profileName.trim();
    const formData = new FormData(event.currentTarget);
    const phoneCountry = String(formData.get("phoneCountry") ?? "PK");
    const normalizedPhone = normalizePhoneNumber(String(formData.get("phone") ?? ""), phoneCountry);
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
    if (!cnicFile) {
      setError("Upload a clear photo of your CNIC to complete this profile.");
      fileInput.current?.focus();
      return;
    }
    const fileError = getCnicFileError(cnicFile);
    if (fileError) {
      setError(fileError);
      fileInput.current?.focus();
      return;
    }

    setBusy(true);
    const supabase = createClient();
    let uploadedPath: string | null = null;
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setError("Your session has expired. Sign in again and retry.");
        return;
      }

      uploadedPath = makeCnicStoragePath(user.id, cnicFile);
      const { error: uploadError } = await supabase.storage.from("verification-docs").upload(uploadedPath, cnicFile, {
        cacheControl: "3600",
        contentType: cnicFile.type,
        upsert: false,
      });
      if (uploadError) {
        setError("We could not upload the CNIC photo. Check the image and try again.");
        return;
      }

      const { error: profileError } = await supabase.rpc("update_my_profile", {
        p_full_name: cleanFullName,
        p_phone: normalizedPhone,
        p_business_name: null,
        p_about: null,
      });
      if (profileError) {
        await supabase.storage.from("verification-docs").remove([uploadedPath]);
        uploadedPath = null;
        setError("We could not save your name and phone. Please check them and retry.");
        return;
      }

      const { error: createError } = await supabase.rpc("create_dealer_profile", {
        p_business_name: cleanProfileName,
        p_kind: kind,
        p_phone: normalizedPhone,
        p_verification_document_path: uploadedPath,
        p_about: about.trim() || null,
      });
      if (createError) {
        await supabase.storage.from("verification-docs").remove([uploadedPath]);
        uploadedPath = null;
        setError(createError.message.includes("already has a lister profile")
          ? "This account already has a property profile. Open My listings to manage it."
          : "We could not finish your profile. Check the details and try again.");
        return;
      }

      uploadedPath = null;
      router.replace("/dealer");
      router.refresh();
    } catch {
      if (uploadedPath) await supabase.storage.from("verification-docs").remove([uploadedPath]);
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
      <label className="block text-sm font-semibold" htmlFor="lister-full-name">Your full name<input autoComplete="name" className="form-input mt-2" id="lister-full-name" maxLength={120} minLength={2} onChange={(event) => setFullName(event.target.value)} placeholder="Your legal name" required value={fullName} /><span className="mt-1 block text-xs font-normal text-muted">{fullName.length}/120 characters</span></label>
      <InternationalPhoneField id="lister-phone" label="Contact phone" required value={initialPhone} />
    </div>
    <label className="block text-sm font-semibold" htmlFor="lister-profile-name">{kind === "owner" ? "Name renters will see" : "Business name"}<input autoComplete="organization" className="form-input mt-2" id="lister-profile-name" maxLength={160} minLength={2} onChange={(event) => setProfileName(event.target.value)} placeholder={kind === "owner" ? "Your name or home profile name" : "Your rental business"} required value={profileName} /><span className="mt-1 block text-xs font-normal text-muted">{profileName.length}/160 characters</span></label>
    <label className="block text-sm font-semibold" htmlFor="lister-about">Short introduction<textarea className="form-input mt-2" id="lister-about" maxLength={2000} minLength={20} onChange={(event) => setAbout(event.target.value)} placeholder={kind === "owner" ? "Introduce yourself and the homes you manage." : "Describe your rental business and the homes you manage."} required value={about} /><span className="mt-1 block text-xs font-normal text-muted">{about.length}/2,000 characters · minimum 20</span></label>

    <div className="rounded-2xl border border-line p-4">
      <label className="block text-sm font-semibold" htmlFor="lister-cnic">CNIC photo <span className="text-danger">Required</span></label>
      <p className="mt-1 text-sm leading-6 text-muted" id="lister-cnic-help">Upload a clear JPG, PNG, or WebP image, up to 5 MB. It stays private and is never shown on your public profile.</p>
      <input accept="image/jpeg,image/png,image/webp" aria-describedby="lister-cnic-help" className="form-input mt-3" id="lister-cnic" onChange={(event) => setCnicFile(event.target.files?.[0] ?? null)} ref={fileInput} required type="file" />
      {cnicFile ? <p className="mt-2 break-all text-xs text-muted">Selected: {cnicFile.name}</p> : null}
      <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-brand-dark"><ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0" size={16} /> Only you and authorized Basera admins can access this verification photo.</p>
    </div>

    <div className="rounded-2xl border border-brand/10 bg-brand-light p-4 text-sm leading-6 text-brand-dark">Your homeowner or dealer profile includes contact details, a public profile page, and a private CNIC photo. Your phone number is shared only when you respond to a renter’s request.</div>
    {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
    <button className="w-full rounded-xl bg-brand px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60 sm:w-auto" disabled={busy}>{busy ? "Saving your private CNIC and profile…" : "Create profile and continue"}</button>
    <p className="text-center text-sm text-muted">Just looking for a home? <Link className="font-bold text-brand underline underline-offset-2" href="/search">Continue as a simple account</Link></p>
  </form>;
}
