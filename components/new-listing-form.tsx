"use client";

import Image from "next/image";
import { ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import { FormSelect } from "@/components/form-select";
import { amenityFilters, amenityOptions, furnishingOptions, type AmenityFilter } from "@/lib/listing-filters";
import { compressPropertyPhoto } from "@/lib/image-compression";
import { MAX_LISTING_AMOUNT } from "@/lib/listing-constants";
import { databaseErrorMessage, publishListingErrorMessage } from "@/lib/errors";

type Area = Pick<Database["public"]["Tables"]["areas"]["Row"], "id" | "name">;
type Lister = { profile_id: string; business_name: string; kind: string; status: string };
type PropertyType = Database["public"]["Enums"]["property_type"];
const propertyTypes: PropertyType[] = ["house", "portion", "flat", "room", "hostel"];
const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

type ListingPreview = { title: string; type: string; area: string; rent: string; advance: string; beds: string; baths: string; size: string; amenities: string[] };

function keepDigits(event: ChangeEvent<HTMLInputElement>, limit: number) {
  event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "").slice(0, limit);
}

function preventNonDigits(event: KeyboardEvent<HTMLInputElement>) {
  const editingKey = ["Backspace", "Delete", "Tab", "Enter", "Escape", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key);
  if (event.ctrlKey || event.metaKey || editingKey || /^[0-9]$/.test(event.key)) return;
  event.preventDefault();
}

export function NewListingForm({ areas, listers }: { areas: Area[]; listers: Lister[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const photoUrls = useRef<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [propertyType, setPropertyType] = useState<PropertyType>("house");
  const [areaId, setAreaId] = useState("");
  const [listerId, setListerId] = useState(listers[0]?.profile_id ?? "");
  const [furnishing, setFurnishing] = useState<Database["public"]["Enums"]["furnishing"]>("unfurnished");
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<{ file: File; url: string }[]>([]);
  const [uploadProgress, setUploadProgress] = useState<{ complete: number; total: number } | null>(null);
  const [step, setStep] = useState(0);
  const [preview, setPreview] = useState<ListingPreview | null>(null);

  useEffect(() => () => photoUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function replacePhotos(files: File[], clearError = true) {
    photoUrls.current.forEach((url) => URL.revokeObjectURL(url));
    const previews = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    photoUrls.current = previews.map((preview) => preview.url);
    setSelectedPhotos(files);
    setPhotoPreviews(previews);
    if (clearError) setError("");
  }

  function addPhotos(files: File[]) {
    const next = [...selectedPhotos];
    const keys = new Set(next.map((file) => `${file.name}:${file.size}:${file.lastModified}`));
    let unsupported = false;
    let overLimit = false;
    for (const file of files) {
      const key = `${file.name}:${file.size}:${file.lastModified}`;
      if (keys.has(key)) continue;
      if (!allowedImageTypes.has(file.type) || file.size > 5 * 1024 * 1024) {
        unsupported = true;
        continue;
      }
      if (next.length === 12) {
        overLimit = true;
        continue;
      }
      keys.add(key);
      next.push(file);
    }
    replacePhotos(next, false);
    setError([
      unsupported ? "Some files were skipped. Use JPG, PNG or WebP images up to 5 MB each." : "",
      overLimit ? "A listing can have at most 12 photos." : "",
    ].filter(Boolean).join(" "));
    if (photoInput.current) photoInput.current.value = "";
  }

  function removePhoto(index: number) {
    replacePhotos(selectedPhotos.filter((_, photoIndex) => photoIndex !== index));
    if (photoInput.current) photoInput.current.value = "";
  }

  function validateCurrentStep() {
    const form = formRef.current;
    const section = form?.querySelector<HTMLElement>(`[data-listing-step="${step}"]`);
    if (!form || !section) return false;
    if (step === 0 && !areas.some((area) => area.id === areaId)) {
      setError("Choose the neighborhood where this home is located.");
      return false;
    }
    const fields = Array.from(section.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea"));
    for (const field of fields) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return false;
      }
    }
    if (step === 1 && (selectedPhotos.length < 4 || selectedPhotos.length > 12)) {
      setError("Add between 4 and 12 photos before reviewing your home.");
      return false;
    }
    return true;
  }

  function advanceStep() {
    setError("");
    if (!validateCurrentStep()) return;
    if (step === 1 && formRef.current) {
      const data = new FormData(formRef.current);
      const title = String(data.get("title") ?? "").trim();
      const area = areas.find((item) => item.id === String(data.get("area_id") ?? ""));
      const selectedAmenities = [...new Set(data.getAll("amenity").filter((value): value is string => typeof value === "string" && amenityFilters.has(value as AmenityFilter)))].map((key) => amenityOptions.find((option) => option.value === key)?.label ?? key);
      setPreview({ title, type: String(data.get("type") ?? ""), area: area?.name ?? "Multan", rent: String(data.get("rent") ?? "0"), advance: String(data.get("advance") || "0"), beds: String(data.get("beds") || "0"), baths: String(data.get("baths") || "0"), size: String(data.get("size_text") ?? "").trim(), amenities: selectedAmenities });
    }
    setStep((current) => Math.min(current + 1, 2));
  }

  async function saveListing(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    let supabase: ReturnType<typeof createClient> | null = null;
    let cleanupDraft: (() => Promise<void>) | null = null;

    try {
      const form = new FormData(event.currentTarget);
      const files = selectedPhotos;
      if (files.length < 4 || files.length > 12) {
        setError("Choose between 4 and 12 photos before saving this home.");
        return;
      }
      if (files.some((file) => !allowedImageTypes.has(file.type) || file.size > 5 * 1024 * 1024)) {
        setError("Use JPG, PNG or WebP photos. Each photo must be 5 MB or smaller.");
        return;
      }

      const typeValue = String(form.get("type") ?? "");
      if (!propertyTypes.includes(typeValue as PropertyType)) {
        setError("Choose a property type from the list.");
        return;
      }
      const areaValue = String(form.get("area_id") ?? "");
      if (!areas.some((area) => area.id === areaValue)) {
        setError("Choose a neighborhood from the list.");
        return;
      }
      const selectedLister = listers.find((lister) => lister.profile_id === String(form.get("lister_id") ?? ""));
      if (!selectedLister) {
        setError("Choose a lister profile that you can manage.");
        return;
      }

      const furnishingValue = String(form.get("furnishing") ?? "");
      if (!furnishingOptions.some((option) => option.value === furnishingValue && option.value !== "")) {
        setError("Choose a furnishing option from the list.");
        return;
      }
      const amenities = [...new Set(form.getAll("amenity").filter((value): value is AmenityFilter => typeof value === "string" && amenityFilters.has(value as AmenityFilter)))];

      const numericFields = [
        { name: "Monthly rent", field: form.get("rent"), minimum: 1, maximum: MAX_LISTING_AMOUNT, optional: false },
        { name: "Advance", field: form.get("advance"), minimum: 0, maximum: MAX_LISTING_AMOUNT, optional: true },
        { name: "Bedrooms", field: form.get("beds"), minimum: 0, maximum: 99, optional: true },
        { name: "Bathrooms", field: form.get("baths"), minimum: 0, maximum: 99, optional: true },
      ];
      for (const item of numericFields) {
        const value = String(item.field ?? "");
        if (item.optional && value === "") continue;
        const number = Number(value);
        if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < item.minimum || number > item.maximum) {
          const range = item.name === "Monthly rent" ? `between 1 and ${MAX_LISTING_AMOUNT.toLocaleString()}` : item.name === "Advance" ? `between 0 and ${MAX_LISTING_AMOUNT.toLocaleString()}` : "a whole number from 0 to 99";
          setError(`${item.name} must be ${range}.`);
          return;
        }
      }

      supabase = createClient();
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) {
        setError("Your session expired. Sign in again to save this listing.");
        return;
      }

      const { data: listing, error: listingError } = await supabase.from("listings").insert({
        dealer_id: selectedLister.profile_id,
        title: String(form.get("title") ?? "").trim(),
        type: typeValue as PropertyType,
        area_id: areaValue,
        rent: Number(form.get("rent")),
        advance: Number(form.get("advance") || 0),
        beds: Number(form.get("beds") || 0),
        baths: Number(form.get("baths") || 0),
        furnishing: furnishingValue as Database["public"]["Enums"]["furnishing"],
        amenities,
        size_text: String(form.get("size_text") ?? "").trim() || null,
        about: String(form.get("about") ?? "").trim() || null,
        status: "draft",
      }).select("id").single();
      if (listingError || !listing) {
        setError(databaseErrorMessage(listingError?.code));
        return;
      }
      const uploadedPaths: string[] = [];
      cleanupDraft = async () => {
        if (uploadedPaths.length) await supabase?.storage.from("listing-photos").remove(uploadedPaths);
        await supabase?.from("listings").delete().eq("id", listing.id);
      };

      const { error: addressError } = await supabase.from("listing_private_details").insert({
        listing_id: listing.id,
        address_line: String(form.get("address_line") ?? "").trim(),
      });
      if (addressError) {
        throw new Error(databaseErrorMessage(addressError.code));
      }

      setUploadProgress({ complete: 0, total: files.length });
      for (const [index, file] of files.entries()) {
        const compressed = await compressPropertyPhoto(file);
        const path = `${selectedLister.profile_id}/${listing.id}/${String(index).padStart(2, "0")}-${crypto.randomUUID()}.jpg`;
        uploadedPaths.push(path);
        const { error: uploadError } = await supabase.storage.from("listing-photos").upload(path, compressed, { contentType: "image/jpeg", upsert: false });
        if (uploadError) throw new Error("We could not upload a photo. Check your connection and try again.");
        setUploadProgress({ complete: index + 1, total: files.length });
      }

      const { error: photoError } = await supabase.from("listing_photos").insert(uploadedPaths.map((path, sort) => ({ listing_id: listing.id, path, sort })));
      if (photoError) throw new Error(databaseErrorMessage(photoError.code));
      cleanupDraft = null;

      if (selectedLister.status === "approved") {
        const { error: publishError } = await supabase.rpc("publish_listing", { p_listing_id: listing.id });
        if (publishError) {
          const notice = publishError.message.includes("Complete your property profile")
            ? "Your home is saved as a private draft. Complete your profile and private CNIC photo, then publish it from My listings."
            : "Your listing is saved as a draft: " + publishListingErrorMessage(publishError.code, publishError.message);
          router.replace(`/dealer?notice=${encodeURIComponent(notice)}`);
          router.refresh();
          return;
        }
      }
      router.replace("/dealer?created=1");
      router.refresh();
    } catch (caught) {
      if (cleanupDraft) {
        try {
          await cleanupDraft();
        } catch {
          // Keep the original upload error visible; cleanup is best effort.
        }
      }
      setError(caught instanceof Error ? caught.message : "We could not save this home. Check your connection and try again.");
    } finally {
      setBusy(false);
      setUploadProgress(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < 2) {
      advanceStep();
      return;
    }
    await saveListing(event);
  }

  return <form className="mt-7 space-y-6 rounded-3xl border border-line bg-white p-5 shadow-[0_20px_60px_rgba(23,43,53,0.07)] sm:p-8" noValidate onSubmit={handleSubmit} ref={formRef}>
    <div aria-label={`Step ${step + 1} of 3: ${["Home basics", "Rent and photos", "Review and save"][step]}`} className="grid grid-cols-3 gap-2" role="group">
      {["Home basics", "Rent & photos", "Review & save"].map((label, index) => <div aria-current={step === index ? "step" : undefined} className={`min-w-0 border-b-2 pb-2 text-xs font-bold sm:text-sm ${step === index ? "border-brand text-brand-dark" : step > index ? "border-brand/40 text-brand" : "border-line text-muted"}`} key={label}><span className="mr-1.5 inline-grid size-6 place-items-center rounded-full bg-brand-light text-[11px]">{index + 1}</span>{label}</div>)}
    </div>
    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2" data-listing-step="0" hidden={step !== 0}>
      <div className="sm:col-span-2"><p className="text-xs font-bold uppercase tracking-wide text-brand">Step 1 of 3</p><h2 className="mt-1 text-xl font-bold text-ink">Tell renters about the home</h2><p className="mt-1 text-sm leading-6 text-muted">Start with its name, type and neighborhood. Keep the full street address private.</p></div>
      {listers.length > 1 ? <FormSelect id="listing-lister" label="List under profile" name="lister_id" onChange={(value) => { setListerId(value); setError(""); }} options={listers.map((lister) => ({ value: lister.profile_id, label: `${lister.business_name} · ${lister.kind}` }))} required value={listerId} /> : <input name="lister_id" type="hidden" value={listerId} />}
      <label className="block text-sm font-semibold sm:col-span-2">Listing title<input autoComplete="off" className="form-input mt-2" maxLength={160} minLength={8} name="title" placeholder="A bright two-bedroom home near Bosan Road" required /></label>
      <FormSelect id="listing-type" label="Property type" name="type" onChange={(value) => { setPropertyType(value as PropertyType); setError(""); }} options={propertyTypes.map((type) => ({ value: type, label: type.charAt(0).toUpperCase() + type.slice(1) }))} value={propertyType} />
      <FormSelect id="listing-area" label="Neighborhood" name="area_id" onChange={(value) => { setAreaId(value); setError(""); }} options={areas.map((area) => ({ value: area.id, label: area.name }))} placeholder="Choose a neighborhood" required value={areaId} />
      <p className="sm:col-span-2 text-sm leading-6 text-muted">Start with the home type and neighborhood. The exact street address will stay private from renters.</p>
    </div>
    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2" data-listing-step="1" hidden={step !== 1}>
      <div className="sm:col-span-2"><p className="text-xs font-bold uppercase tracking-wide text-brand">Step 2 of 3</p><h2 className="mt-1 text-xl font-bold text-ink">Set the rent and add photos</h2><p className="mt-1 text-sm leading-6 text-muted">Enter the monthly price, room count and a few useful details, then add clear photos of the actual home.</p></div>
      <label className="block text-sm font-semibold">Monthly rent <span className="font-normal text-muted">(PKR)</span><input autoComplete="off" className="form-input mt-2" inputMode="numeric" maxLength={10} name="rent" onChange={(event) => keepDigits(event, 10)} onKeyDown={preventNonDigits} pattern="[0-9]*" placeholder="e.g. 45000" required type="text" /><span className="mt-1 block text-xs font-normal text-muted">Enter digits only, without commas or currency symbols.</span></label>
      <label className="block text-sm font-semibold">Advance <span className="font-normal text-muted">(PKR)</span><input autoComplete="off" className="form-input mt-2" defaultValue="0" inputMode="numeric" maxLength={10} name="advance" onChange={(event) => keepDigits(event, 10)} onKeyDown={preventNonDigits} pattern="[0-9]*" type="text" /></label>
      <label className="block text-sm font-semibold">Bedrooms<input autoComplete="off" className="form-input mt-2" defaultValue="0" inputMode="numeric" maxLength={2} name="beds" onChange={(event) => keepDigits(event, 2)} onKeyDown={preventNonDigits} pattern="[0-9]*" type="text" /></label>
      <label className="block text-sm font-semibold">Bathrooms<input autoComplete="off" className="form-input mt-2" defaultValue="0" inputMode="numeric" maxLength={2} name="baths" onChange={(event) => keepDigits(event, 2)} onKeyDown={preventNonDigits} pattern="[0-9]*" type="text" /></label>
      <FormSelect id="listing-furnishing" label="Furnishing" name="furnishing" onChange={(value) => { setFurnishing(value as Database["public"]["Enums"]["furnishing"]); setError(""); }} options={furnishingOptions.filter((option) => option.value !== "")} value={furnishing} />
      <label className="block text-sm font-semibold">Size <span className="font-normal text-muted">(optional)</span><input autoComplete="off" className="form-input mt-2" maxLength={80} name="size_text" placeholder="5 marla" /></label>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-semibold">Home features <span className="font-normal text-muted">(optional)</span></legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {amenityOptions.map((option) => <label className="cursor-pointer" key={option.value}>
            <input className="peer sr-only" name="amenity" type="checkbox" value={option.value} />
            <span className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-3 py-2 text-sm font-semibold text-muted transition hover:border-brand/50 hover:text-brand-dark peer-checked:border-brand peer-checked:bg-brand-light peer-checked:text-brand-dark peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">{option.label}</span>
          </label>)}
        </div>
      </fieldset>
      <label className="block text-sm font-semibold sm:col-span-2">Exact street address <span className="font-normal text-muted">(private; not shown to renters)</span><input autoComplete="street-address" className="form-input mt-2" maxLength={300} minLength={4} name="address_line" required /></label>
      <label className="block text-sm font-semibold sm:col-span-2">Description <span className="font-normal text-muted">(optional)</span><textarea className="form-input mt-2" maxLength={5000} name="about" placeholder="Share what makes this home comfortable." /></label>

      <div className="sm:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><label className="text-sm font-semibold" htmlFor="listing-photos">Home photos</label><p className="mt-1 text-sm leading-5 text-muted" id="listing-photos-help">Add 4–12 JPG, PNG, or WebP images in one or more batches. Max 5 MB each. Use photos of the rooms and outside, not screenshots or documents.</p></div>
          <span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand-dark">{selectedPhotos.length} / 12 selected</span>
        </div>
        <div className="mt-3 rounded-2xl border border-dashed border-brand/30 bg-[#F8FAFA] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-light text-brand"><ImagePlus aria-hidden="true" size={21} /></span>
            <div><p className="font-semibold">Add clear photos of the home</p><p className="mt-1 text-sm leading-5 text-muted">Good photos help renters understand the rooms before they request a visit.</p></div>
          </div>
          <input ref={photoInput} accept="image/jpeg,image/png,image/webp" aria-describedby="listing-photos-help" className="form-input mt-4" id="listing-photos" multiple name="photos" onChange={(event) => addPhotos(Array.from(event.currentTarget.files ?? []))} type="file" />
          {photoPreviews.length ? <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photoPreviews.map((preview, index) => <li className="min-w-0 overflow-hidden rounded-xl border border-line bg-white" key={`${preview.file.name}-${preview.file.lastModified}-${index}`}>
              <div className="relative aspect-[4/3] bg-brand-light"><Image alt={`Preview of ${preview.file.name}`} className="object-cover" fill sizes="(max-width: 640px) 45vw, 180px" src={preview.url} unoptimized /></div>
              <div className="flex min-w-0 items-center justify-between gap-2 p-2">
                <span className="truncate text-xs font-medium text-muted" title={preview.file.name}>{preview.file.name}</span>
                <button aria-label={`Remove ${preview.file.name}`} className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-red-50 hover:text-danger" onClick={() => removePhoto(index)} type="button"><X aria-hidden="true" size={16} /></button>
              </div>
            </li>)}
          </ul> : null}
          {selectedPhotos.length ? <button className="mt-3 text-sm font-semibold text-muted underline underline-offset-4 transition hover:text-danger" onClick={() => { replacePhotos([]); if (photoInput.current) photoInput.current.value = ""; }} type="button">Clear photos</button> : null}
        </div>
      </div>
    </div>

    <section aria-labelledby="listing-preview-heading" className="space-y-5" data-listing-step="2" hidden={step !== 2}>
      <div>
        <p className="text-sm font-semibold text-brand">Review your home</p>
        <p className="text-xs font-bold uppercase tracking-wide text-brand">Step 3 of 3</p>
        <h2 className="mt-1 text-xl font-bold text-ink" id="listing-preview-heading">Review your listing</h2>
        <p className="mt-1 text-sm leading-6 text-muted">Check the photos, rent and location. You can go back to edit anything before saving.</p>
      </div>
      {preview ? <div className="overflow-hidden rounded-2xl border border-line bg-[#F8FAFA]">
        {photoPreviews.length ? <div className="grid grid-cols-4 gap-1 sm:h-56">
          {photoPreviews.slice(0, 4).map((photo, index) => <div className={`relative min-h-20 bg-brand-light ${index === 0 ? "col-span-2 row-span-2 h-full" : "h-24 sm:h-full"}`} key={`${photo.file.name}-${photo.file.lastModified}-${index}`}><Image alt={`Listing preview ${index + 1}`} className="object-cover" fill sizes="(max-width: 640px) 50vw, 240px" src={photo.url} unoptimized />{index === 3 && photoPreviews.length > 4 ? <span className="absolute inset-0 grid place-items-center bg-black/55 text-sm font-bold text-white">+{photoPreviews.length - 4} more</span> : null}</div>)}
        </div> : null}
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-muted">{preview.type} · {preview.area}</p><h3 className="mt-1 text-lg font-bold text-ink">{preview.title || "Your home listing"}</h3></div><p className="text-lg font-extrabold text-brand-dark">PKR {Number(preview.rent || 0).toLocaleString("en-PK")}<span className="text-sm font-semibold text-muted"> / month</span></p></div>
          <div className="flex flex-wrap gap-2 text-sm text-muted"><span className="rounded-lg bg-white px-3 py-2">Advance PKR {Number(preview.advance || 0).toLocaleString("en-PK")}</span><span className="rounded-lg bg-white px-3 py-2">{preview.beds} bedrooms</span><span className="rounded-lg bg-white px-3 py-2">{preview.baths} bathrooms</span>{preview.size ? <span className="rounded-lg bg-white px-3 py-2">{preview.size}</span> : null}</div>
          {preview.amenities.length ? <div className="flex flex-wrap gap-2">{preview.amenities.map((amenity) => <span className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-muted" key={amenity}>{amenity}</span>)}</div> : null}
          <p className="text-sm leading-6 text-muted">Your exact street address stays private. {listers.find((lister) => lister.profile_id === listerId)?.status === "approved" ? "Saving will publish this home to renter search." : "This profile cannot publish right now, so saving will keep this home private as a draft."}</p>
        </div>
      </div> : null}
    </section>

    {uploadProgress ? <div aria-live="polite" className="rounded-xl bg-brand-light p-3 text-sm font-semibold text-brand-dark" role="status">Uploading photo {Math.min(uploadProgress.complete + 1, uploadProgress.total)} of {uploadProgress.total} to Basera storage…</div> : null}
    {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
    <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
      {step > 0 ? <button className="min-h-12 rounded-xl border border-line px-5 font-bold text-ink transition hover:bg-[#F8FAFA]" disabled={busy} onClick={() => { setError(""); setStep((current) => Math.max(current - 1, 0)); }} type="button">Back</button> : <span />}
      <button className="min-h-12 w-full rounded-xl bg-brand px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60 sm:w-auto" disabled={busy} type="submit">{busy ? "Saving your home…" : step === 0 ? "Continue to rent and photos" : step === 1 ? "Review listing" : listers.find((lister) => lister.profile_id === listerId)?.status === "approved" ? "Save and publish" : "Save private draft"}</button>
    </div>
  </form>;
}
