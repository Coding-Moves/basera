"use client";

import { useActionState, useState } from "react";
import { saveProfile, type ProfileFormState } from "@/app/actions/profile";
import { InternationalPhoneField } from "@/components/international-phone-field";

const initialState: ProfileFormState = { error: null, success: false };

export function ProfileEditForm({ fullName: initialFullName, phone, businessName: initialBusinessName, about: initialAbout, canEditBusiness, kind }: {
  fullName: string;
  phone: string;
  businessName: string;
  about: string;
  canEditBusiness: boolean;
  kind: "owner" | "dealer" | "agency" | null;
}) {
  const [state, formAction, pending] = useActionState(saveProfile, initialState);
  const [fullName, setFullName] = useState(initialFullName);
  const [businessName, setBusinessName] = useState(initialBusinessName);
  const [about, setAbout] = useState(initialAbout);

  return <form action={formAction} className="grid gap-5">
    <div className="grid gap-5 sm:grid-cols-2">
      <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="profile-full-name">
        <span>Full name</span>
        <input autoComplete="name" className="form-input" id="profile-full-name" maxLength={120} minLength={2} name="fullName" onChange={(event) => setFullName(event.target.value)} placeholder="Enter your full name" required value={fullName} />
        <span className="text-xs font-normal text-muted">{fullName.length}/120 characters</span>
      </label>
      <InternationalPhoneField id="profile-phone" label="Phone number" required={canEditBusiness} value={phone} />
    </div>
    {canEditBusiness ? <>
      <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="profile-business-name">
        <span>{kind === "owner" ? "Name renters will see" : "Business name"}</span>
        <input autoComplete="organization" className="form-input" id="profile-business-name" maxLength={160} minLength={2} name="businessName" onChange={(event) => setBusinessName(event.target.value)} placeholder={kind === "owner" ? "Your name or home profile name" : "Your rental business name"} required value={businessName} />
        <span className="text-xs font-normal text-muted">{businessName.length}/160 characters · minimum 2</span>
      </label>
      <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="profile-about">
        <span>About your homes</span>
        <textarea className="form-input min-h-28 resize-y" id="profile-about" maxLength={2000} minLength={20} name="about" onChange={(event) => setAbout(event.target.value)} placeholder="Tell renters about your homes, area, and what to expect." required value={about} />
        <span className="text-xs font-normal text-muted">{about.length}/2,000 characters · minimum 20</span>
      </label>
    </> : <input name="businessName" type="hidden" value="" />}
    {state.error ? <p aria-live="polite" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{state.error}</p> : null}
    {state.success ? <p aria-live="polite" className="rounded-xl bg-brand-light px-4 py-3 text-sm font-semibold text-brand-dark">Your profile has been saved.</p> : null}
    <div><button className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-65" disabled={pending} type="submit">{pending ? "Saving…" : "Save profile"}</button></div>
  </form>;
}
