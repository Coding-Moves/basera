"use client";

import { useActionState } from "react";
import { saveProfile, type ProfileFormState } from "@/app/actions/profile";

const initialState: ProfileFormState = { error: null, success: false };

export function ProfileEditForm({ fullName, phone, businessName, about, canEditBusiness, kind }: {
  fullName: string;
  phone: string;
  businessName: string;
  about: string;
  canEditBusiness: boolean;
  kind: "owner" | "dealer" | "agency" | null;
}) {
  const [state, formAction, pending] = useActionState(saveProfile, initialState);

  return <form action={formAction} className="grid gap-5">
    <div className="grid gap-5 sm:grid-cols-2">
      <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="profile-full-name">
        Full name
        <input autoComplete="name" className="form-input" id="profile-full-name" maxLength={120} name="fullName" required defaultValue={fullName} />
      </label>
      <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="profile-phone">
        Phone number {!canEditBusiness ? <span className="font-normal text-muted">(optional)</span> : null}
        <input autoComplete="tel" className="form-input" id="profile-phone" inputMode="tel" maxLength={32} name="phone" required={canEditBusiness} type="tel" defaultValue={phone} />
      </label>
    </div>
    {canEditBusiness ? <>
      <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="profile-business-name">
        {kind === "owner" ? "Name renters will see" : "Business name"}
        <input className="form-input" id="profile-business-name" maxLength={160} minLength={2} name="businessName" required defaultValue={businessName} />
      </label>
      <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="profile-about">
        About your homes
        <textarea className="form-input min-h-28 resize-y" id="profile-about" maxLength={2000} minLength={20} name="about" required defaultValue={about} />
      </label>
    </> : <input name="businessName" type="hidden" value="" />}
    {state.error ? <p aria-live="polite" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{state.error}</p> : null}
    {state.success ? <p aria-live="polite" className="rounded-xl bg-brand-light px-4 py-3 text-sm font-semibold text-brand-dark">Your profile has been saved.</p> : null}
    <div><button className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-65" disabled={pending} type="submit">{pending ? "Saving…" : "Save profile"}</button></div>
  </form>;
}
