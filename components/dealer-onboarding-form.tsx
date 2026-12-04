"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { FormSelect } from "@/components/form-select";

type ListerKind = "owner" | "dealer" | "agency";

export function DealerOnboardingForm({
  initialAbout = "",
  initialBusinessName = "",
  initialKind = "owner",
  initialPhone = "",
  needsVerification = false,
}: {
  initialAbout?: string;
  initialBusinessName?: string;
  initialKind?: ListerKind;
  initialPhone?: string;
  needsVerification?: boolean;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<ListerKind>(initialKind);
  const [businessName, setBusinessName] = useState(initialBusinessName);
  const [phone, setPhone] = useState(initialPhone);
  const [about, setAbout] = useState(initialAbout);
  const [document, setDocument] = useState<File | null>(null);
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
    if (!document) {
      setError("Choose a clear photo of the front of your CNIC to continue.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(document.type)) {
      setError("Upload a JPG, PNG or WebP image.");
      return;
    }
    if (document.size > 5 * 1024 * 1024) {
      setError("The CNIC image must be 5 MB or smaller.");
      return;
    }

    setBusy(true);
    let supabase: ReturnType<typeof createClient> | undefined;
    let uploadedPath: string | null = null;
    try {
      supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setError("Your session has expired. Sign in again and retry.");
        return;
      }
      const extension = document.type === "image/jpeg" ? "jpg" : document.type === "image/png" ? "png" : "webp";
      uploadedPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("verification-docs").upload(uploadedPath, document, {
        contentType: document.type,
        cacheControl: "60",
        upsert: false,
      });
      if (uploadError) {
        setError("We could not securely upload that image. Check your connection and try again.");
        return;
      }

      const result = needsVerification
        ? await supabase.rpc("update_lister_verification", {
            p_phone: normalizedPhone,
            p_verification_document_path: uploadedPath,
          })
        : await supabase.rpc("create_dealer_profile", {
            p_business_name: businessName.trim(),
            p_kind: kind,
            p_phone: normalizedPhone,
            p_verification_document_path: uploadedPath,
            p_about: about.trim() || null,
          });
      if (result.error) {
        await supabase.storage.from("verification-docs").remove([uploadedPath]);
        uploadedPath = null;
        setError("We could not save your lister profile. Check the details and try again.");
        return;
      }
      uploadedPath = null;
      router.replace("/dealer");
      router.refresh();
    } catch {
      if (uploadedPath && supabase) await supabase.storage.from("verification-docs").remove([uploadedPath]);
      setError("We could not save your profile. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="space-y-6 rounded-3xl border border-line bg-white p-6 shadow-[0_20px_60px_rgba(23,43,53,0.07)] sm:p-8" onSubmit={submit}>
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Profile details</p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight">{needsVerification ? "Finish your verification" : "Set up your profile"}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{needsVerification ? "Your profile is saved. Add your contact number and CNIC photo so the team can review it." : "Add your contact details and a CNIC photo. Your profile stays private until our team reviews it."}</p>
    </div>
    {needsVerification ? <div className="rounded-xl bg-brand-light p-4 text-sm font-semibold text-brand-dark">{businessName} · {initialKind}</div> : <>
      <FormSelect id="dealer-kind" label="Lister profile" name="kind" onChange={(value) => setKind(value as ListerKind)} options={[{ value: "owner", label: "Property owner" }, { value: "dealer", label: "Property dealer / manager" }, { value: "agency", label: "Agency" }]} value={kind} />
      <label className="block text-sm font-semibold">Name shown on your profile<input autoComplete="organization" className="form-input mt-2" maxLength={160} minLength={2} onChange={(event) => setBusinessName(event.target.value)} placeholder="Your name or agency" required value={businessName} /></label>
      <label className="block text-sm font-semibold">Short introduction <span className="font-normal text-muted">(optional)</span><textarea className="form-input mt-2" maxLength={2000} onChange={(event) => setAbout(event.target.value)} placeholder="Tell renters a little about your experience." value={about} /></label>
    </>}
    <label className="block text-sm font-semibold">Contact phone<input autoComplete="tel" className="form-input mt-2" inputMode="tel" maxLength={32} onChange={(event) => setPhone(event.target.value)} placeholder="+92 300 1234567" required type="tel" value={phone} /></label>
    <label className="block text-sm font-semibold">CNIC photo <span className="font-normal text-muted">(front, JPG/PNG/WebP, up to 5 MB)</span>
      <input accept="image/jpeg,image/png,image/webp" className="form-input mt-2 cursor-pointer file:mr-3 file:rounded-lg file:border-0 file:bg-brand-light file:px-3 file:py-2 file:text-sm file:font-bold file:text-brand-dark" onChange={(event) => setDocument(event.target.files?.[0] ?? null)} required type="file" />
    </label>
    <div className="rounded-2xl border border-brand/10 bg-brand-light p-4 text-sm leading-6 text-brand-dark">Your ID image is stored in private storage. Only you and Basera admins can view it. Owner, dealer and agency profiles need approval before homes can be published; you can prepare private drafts while approval is pending.</div>
    {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
    <button className="w-full rounded-xl bg-brand px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60 sm:w-auto" disabled={busy}>{busy ? "Submitting securely…" : needsVerification ? "Submit for review" : "Create lister profile"}</button>
  </form>;
}
