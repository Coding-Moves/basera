"use client";

import Image from "next/image";
import { ImagePlus, MapPin, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import { FormSelect } from "@/components/form-select";
import { amenityFilters, amenityOptions, furnishingOptions, type AmenityFilter } from "@/lib/listing-filters";

type Area = Pick<Database["public"]["Tables"]["areas"]["Row"], "id" | "name">;
type Lister = { profile_id: string; business_name: string; kind: string; status: string };
type PropertyType = Database["public"]["Enums"]["property_type"];
const propertyTypes: PropertyType[] = ["house", "portion", "flat", "room", "hostel"];
const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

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
    let skipped = 0;
    for (const file of files) {
      const key = `${file.name}:${file.size}:${file.lastModified}`;
      if (keys.has(key)) continue;
      if (next.length === 12) {
        skipped += 1;
        continue;
      }
      keys.add(key);
      next.push(file);
    }
    replacePhotos(next, false);
    setError(skipped ? "A listing can have at most 12 photos. Extra files were not added." : "");
    if (photoInput.current) photoInput.current.value = "";
  }

  function removePhoto(index: number) {
    replacePhotos(selectedPhotos.filter((_, photoIndex) => photoIndex !== index));
    if (photoInput.current) photoInput.current.value = "";
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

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

      const selectedListerId = String(form.get("lister_id") ?? "");
      const selectedLister = listers.find((lister) => lister.profile_id === selectedListerId);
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
        { name: "Monthly rent", field: form.get("rent"), minimum: 1, maximum: 9_999_999_999, optional: false },
        { name: "Advance", field: form.get("advance"), minimum: 0, maximum: 9_999_999_999, optional: true },
        { name: "Bedrooms", field: form.get("beds"), minimum: 0, maximum: 99, optional: true },
        { name: "Bathrooms", field: form.get("baths"), minimum: 0, maximum: 99, optional: true },
      ];
      for (const item of numericFields) {
        const value = String(item.field ?? "");
        if (item.optional && value === "") continue;
        const number = Number(value);
        if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < item.minimum || number > item.maximum) {
          setError(`${item.name} must contain digits only${item.name === "Monthly rent" ? " and be greater than zero" : ""}.`);
          return;
        }
      }

      const supabase = createClient();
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
        setError(listingError?.message ?? "We could not create this draft. Try again.");
        return;
      }

      const { error: addressError } = await supabase.from("listing_private_details").insert({
        listing_id: listing.id,
        address_line: String(form.get("address_line") ?? "").trim(),
      });
      if (addressError) {
        await supabase.from("listings").delete().eq("id", listing.id);
        setError(addressError.message);
        return;
      }

      const paths: string[] = [];
      setUploadProgress({ complete: 0, total: files.length });
      for (const [index, file] of files.entries()) {
        const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
        const path = `${selectedLister.profile_id}/${listing.id}/${String(index).padStart(2, "0")}-${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("listing-photos").upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) {
          if (paths.length) await supabase.storage.from("listing-photos").remove(paths);
          await supabase.from("listings").delete().eq("id", listing.id);
          setError(uploadError.message);
          return;
        }
        paths.push(path);
        setUploadProgress({ complete: index + 1, total: files.length });
      }

      const { error: photoError } = await supabase.from("listing_photos").insert(paths.map((path, sort) => ({ listing_id: listing.id, path, sort })));
      if (photoError) {
        await supabase.storage.from("listing-photos").remove(paths);
        await supabase.from("listings").delete().eq("id", listing.id);
        setError(photoError.message);
        return;
      }

      if (selectedLister.status === "approved") {
        const { error: publishError } = await supabase.rpc("publish_listing", { p_listing_id: listing.id });
        if (publishError) {
          router.replace(`/dealer?notice=${encodeURIComponent("Your listing is saved as a draft: " + publishError.message)}`);
          router.refresh();
          return;
        }
      }
      router.replace("/dealer?created=1");
      router.refresh();
    } catch {
      setError("We could not save this home. Check your connection and try again.");
    } finally {
      setBusy(false);
      setUploadProgress(null);
    }
  }

  return <form className="mt-7 space-y-6 rounded-3xl border border-line bg-white p-5 shadow-[0_20px_60px_rgba(23,43,53,0.07)] sm:p-8" onSubmit={submit}>
    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
      {listers.length > 1 ? <FormSelect id="listing-lister" label="List under profile" name="lister_id" onChange={(value) => { setListerId(value); setError(""); }} options={listers.map((lister) => ({ value: lister.profile_id, label: `${lister.business_name} · ${lister.kind}` }))} required value={listerId} /> : <input name="lister_id" type="hidden" value={listerId} />}
      <label className="block text-sm font-semibold sm:col-span-2">Listing title<input autoComplete="off" className="form-input mt-2" maxLength={160} minLength={8} name="title" placeholder="A bright two-bedroom home near Bosan Road" required /></label>
      <FormSelect id="listing-type" label="Property type" name="type" onChange={(value) => { setPropertyType(value as PropertyType); setError(""); }} options={propertyTypes.map((type) => ({ value: type, label: type.charAt(0).toUpperCase() + type.slice(1) }))} value={propertyType} />
      <FormSelect id="listing-area" label="Neighborhood" name="area_id" onChange={(value) => { setAreaId(value); setError(""); }} options={areas.map((area) => ({ value: area.id, label: area.name }))} placeholder="Choose a neighborhood" required value={areaId} />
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
          <div><label className="text-sm font-semibold" htmlFor="listing-photos">Home photos</label><p className="mt-1 text-sm leading-5 text-muted" id="listing-photos-help">Add 4–12 JPG, PNG, or WebP images in one or more batches. Max 5 MB each.</p></div>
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

    {listers.find((lister) => lister.profile_id === listerId)?.status !== "approved" ? <p className="flex items-start gap-3 rounded-2xl border border-brand/10 bg-brand-light p-4 text-sm leading-6 text-brand-dark"><MapPin aria-hidden="true" className="mt-0.5 shrink-0" size={17} />This lister profile is awaiting review. Photos and details will be saved as a private draft until approval.</p> : null}
    {uploadProgress ? <div aria-live="polite" className="rounded-xl bg-brand-light p-3 text-sm font-semibold text-brand-dark" role="status">Uploading photo {Math.min(uploadProgress.complete + 1, uploadProgress.total)} of {uploadProgress.total} to Basera storage…</div> : null}
    {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
    <button className="w-full rounded-xl bg-brand px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60 sm:w-auto" disabled={busy}>{busy ? "Saving your home…" : listers.find((lister) => lister.profile_id === listerId)?.status === "approved" ? "Save and publish home" : "Save private draft"}</button>
  </form>;
}
