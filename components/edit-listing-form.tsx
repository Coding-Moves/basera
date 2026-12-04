"use client";

import Image from "next/image";
import Link from "next/link";
import { ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { FormSelect } from "@/components/form-select";
import type { Database } from "@/lib/supabase/database.types";
import { amenityOptions, furnishingOptions, type AmenityFilter } from "@/lib/listing-filters";
import { compressPropertyPhoto } from "@/lib/image-compression";
import { MAX_LISTING_AMOUNT } from "@/lib/listing-constants";
import { databaseErrorMessage } from "@/lib/errors";

type ListingType = Database["public"]["Enums"]["property_type"];
type Furnishing = Database["public"]["Enums"]["furnishing"];
type Area = Pick<Database["public"]["Tables"]["areas"]["Row"], "id" | "name">;
type ExistingPhoto = { id: string; path: string; url: string; sort: number };
type PhotoItem = { id: string | null; path: string | null; url: string; file: File | null };
const propertyTypes: ListingType[] = ["house", "portion", "flat", "room", "hostel"];
const acceptedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function keepDigits(event: ChangeEvent<HTMLInputElement>, limit: number) {
  event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "").slice(0, limit);
}

function preventNonDigits(event: KeyboardEvent<HTMLInputElement>) {
  const editingKey = ["Backspace", "Delete", "Tab", "Enter", "Escape", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key);
  if (event.ctrlKey || event.metaKey || editingKey || /^[0-9]$/.test(event.key)) return;
  event.preventDefault();
}

export function EditListingForm({ listing, addressLine, areas, photos, dealerId }: {
  listing: Pick<Database["public"]["Tables"]["listings"]["Row"], "id" | "title" | "type" | "area_id" | "rent" | "advance" | "beds" | "baths" | "size_text" | "furnishing" | "amenities" | "about">;
  addressLine: string;
  areas: Area[];
  photos: ExistingPhoto[];
  dealerId: string;
}) {
  const router = useRouter();
  const photoInput = useRef<HTMLInputElement>(null);
  const objectUrls = useRef<string[]>([]);
  const [items, setItems] = useState<PhotoItem[]>(() => photos.map((photo) => ({ id: photo.id, path: photo.path, url: photo.url, file: null })));
  const [amenities, setAmenities] = useState<string[]>(listing.amenities);
  const [type, setType] = useState<ListingType>(listing.type);
  const [areaId, setAreaId] = useState(listing.area_id);
  const [furnishing, setFurnishing] = useState<Furnishing>(listing.furnishing as Furnishing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<{ complete: number; total: number } | null>(null);

  useEffect(() => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function addPhotos(files: File[]) {
    const next = [...items];
    let skipped = 0;
    for (const file of files) {
      if (!acceptedImageTypes.has(file.type) || file.size > 5 * 1024 * 1024) {
        skipped += 1;
        continue;
      }
      if (next.length >= 12) {
        skipped += 1;
        continue;
      }
      const url = URL.createObjectURL(file);
      objectUrls.current.push(url);
      next.push({ id: null, path: null, url, file });
    }
    setItems(next);
    setError(skipped ? "Some photos were skipped. Use JPG, PNG or WebP images up to 5 MB each, with no more than 12 photos." : "");
    if (photoInput.current) photoInput.current.value = "";
  }

  function removePhoto(index: number) {
    const photo = items[index];
    if (photo.file) {
      URL.revokeObjectURL(photo.url);
      objectUrls.current = objectUrls.current.filter((url) => url !== photo.url);
    }
    setItems(items.filter((_, itemIndex) => itemIndex !== index));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const type = String(form.get("type") ?? "");
    const areaId = String(form.get("area_id") ?? "");
    const address = String(form.get("address_line") ?? "").trim();
    const rentText = String(form.get("rent") ?? "");
    const advanceText = String(form.get("advance") ?? "");
    const bedsText = String(form.get("beds") ?? "");
    const bathsText = String(form.get("baths") ?? "");
    const furnishing = String(form.get("furnishing") ?? "");

    if (title.length < 8 || title.length > 160) {
      setError("The listing title must be between 8 and 160 characters.");
      setBusy(false);
      return;
    }
    if (!propertyTypes.includes(type as ListingType) || !areas.some((area) => area.id === areaId)) {
      setError("Choose a valid home type and neighborhood.");
      setBusy(false);
      return;
    }
    const roomValues = [bedsText, bathsText];
    if (!/^\d+$/.test(rentText) || Number(rentText) < 1 || Number(rentText) > MAX_LISTING_AMOUNT || !/^\d+$/.test(advanceText) || Number(advanceText) > MAX_LISTING_AMOUNT || roomValues.some((value) => !/^\d+$/.test(value) || Number(value) > 99)) {
      setError(`Rent must be 1–${MAX_LISTING_AMOUNT.toLocaleString()} PKR, advance 0–${MAX_LISTING_AMOUNT.toLocaleString()} PKR, and room counts 0–99.`);
      setBusy(false);
      return;
    }
    if (!furnishingOptions.some((option) => option.value === furnishing && option.value !== "")) {
      setError("Choose a furnishing option.");
      setBusy(false);
      return;
    }
    if (address.length < 4 || address.length > 300) {
      setError("Enter the private street address (4–300 characters).");
      setBusy(false);
      return;
    }
    if (items.length < 4 || items.length > 12) {
      setError("Keep between 4 and 12 photos on this listing.");
      setBusy(false);
      return;
    }

    const uploadedPaths: string[] = [];
    const newItems = items.filter((item) => item.file);
    let updateCommitted = false;
    let updateRpcPending = false;
    let cleanupClient: ReturnType<typeof createClient> | null = null;
    setProgress({ complete: 0, total: newItems.length });

    try {
      const supabase = createClient();
      cleanupClient = supabase;
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error("Your session expired. Sign in again to edit this home.");

      const photoPayload: { path: string; lat: number | null; lng: number | null; captured_at: string | null }[] = [];
      for (const [index, item] of items.entries()) {
        if (item.file) {
          const compressed = await compressPropertyPhoto(item.file);
          const path = `${dealerId}/${listing.id}/edit-${crypto.randomUUID()}.jpg`;
          uploadedPaths.push(path);
          const { error: uploadError } = await supabase.storage.from("listing-photos").upload(path, compressed, { contentType: "image/jpeg", upsert: false });
          if (uploadError) throw new Error("We could not upload a photo. Check your connection and try again.");
          photoPayload.push({ path, lat: null, lng: null, captured_at: null });
          setProgress({ complete: uploadedPaths.length, total: newItems.length });
        } else if (item.path) {
          photoPayload.push({ path: item.path, lat: null, lng: null, captured_at: null });
        }
        if (index + 1 === items.length && photoPayload.length !== items.length) throw new Error("One or more photos could not be prepared. Please try again.");
      }

      updateRpcPending = true;
      const { error: updateError } = await supabase.rpc("update_listing", {
        p_listing_id: listing.id,
        p_listing: {
          title,
          type,
          area_id: areaId,
          rent: Number(rentText),
          advance: Number(advanceText),
          beds: Number(bedsText),
          baths: Number(bathsText),
          size_text: String(form.get("size_text") ?? "").trim() || null,
          furnishing,
          amenities,
          about: String(form.get("about") ?? "").trim() || null,
        },
        p_address_line: address,
        p_photos: photoPayload,
      });
      updateRpcPending = false;
      if (updateError) throw new Error(databaseErrorMessage(updateError.code));
      updateCommitted = true;

      const retainedPaths = new Set(photoPayload.map((photo) => photo.path));
      const removedPaths = photos.map((photo) => photo.path).filter((path) => !retainedPaths.has(path));
      if (removedPaths.length) {
        const { error: cleanupError } = await supabase.storage.from("listing-photos").remove(removedPaths);
        if (cleanupError) {
          router.replace(`/dealer?updated=1&notice=${encodeURIComponent("Your changes were saved, but some old photo files could not be removed.")}`);
          router.refresh();
          return;
        }
      }
      router.replace("/dealer?updated=1");
      router.refresh();
    } catch (caught) {
      if (updateCommitted) {
        router.replace(`/dealer?updated=1&notice=${encodeURIComponent("Your changes were saved, but some old photo files may remain in storage.")}`);
        router.refresh();
      } else if (updateRpcPending) {
        router.replace(`/dealer?notice=${encodeURIComponent("We could not confirm whether the changes were saved. Open the listing and check before trying again.")}`);
        router.refresh();
      } else {
        try {
          if (uploadedPaths.length) await cleanupClient?.storage.from("listing-photos").remove(uploadedPaths);
        } catch {
          // Keep the original update error visible; cleanup is best effort.
        }
        setError(caught instanceof Error ? caught.message : "We could not update this home. Check your connection and try again.");
      }
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return <form className="mt-7 space-y-6 rounded-3xl border border-line bg-white p-5 shadow-[0_20px_60px_rgba(23,43,53,0.07)] sm:p-8" onSubmit={submit}>
    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
      <label className="block text-sm font-semibold sm:col-span-2">Listing title<input autoComplete="off" className="form-input mt-2" maxLength={160} minLength={8} name="title" required defaultValue={listing.title} /></label>
      <FormSelect id="edit-listing-type" label="Property type" name="type" onChange={(value) => setType(value as ListingType)} options={propertyTypes.map((value) => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1) }))} value={type} />
      <FormSelect id="edit-listing-area" label="Neighborhood" name="area_id" onChange={setAreaId} options={areas.map((area) => ({ value: area.id, label: area.name }))} value={areaId} />
      <label className="block text-sm font-semibold">Monthly rent <span className="font-normal text-muted">(PKR)</span><input autoComplete="off" className="form-input mt-2" inputMode="numeric" maxLength={10} name="rent" onChange={(event) => keepDigits(event, 10)} onKeyDown={preventNonDigits} pattern="[0-9]*" required type="text" defaultValue={String(listing.rent)} /></label>
      <label className="block text-sm font-semibold">Advance <span className="font-normal text-muted">(PKR)</span><input autoComplete="off" className="form-input mt-2" inputMode="numeric" maxLength={10} name="advance" onChange={(event) => keepDigits(event, 10)} onKeyDown={preventNonDigits} pattern="[0-9]*" type="text" defaultValue={String(listing.advance)} /></label>
      <label className="block text-sm font-semibold">Bedrooms<input autoComplete="off" className="form-input mt-2" inputMode="numeric" maxLength={2} name="beds" onChange={(event) => keepDigits(event, 2)} onKeyDown={preventNonDigits} pattern="[0-9]*" type="text" defaultValue={String(listing.beds)} /></label>
      <label className="block text-sm font-semibold">Bathrooms<input autoComplete="off" className="form-input mt-2" inputMode="numeric" maxLength={2} name="baths" onChange={(event) => keepDigits(event, 2)} onKeyDown={preventNonDigits} pattern="[0-9]*" type="text" defaultValue={String(listing.baths)} /></label>
      <FormSelect id="edit-listing-furnishing" label="Furnishing" name="furnishing" onChange={(value) => setFurnishing(value as Furnishing)} options={furnishingOptions.filter((option) => option.value !== "")} value={furnishing} />
      <label className="block text-sm font-semibold">Size <span className="font-normal text-muted">(optional)</span><input autoComplete="off" className="form-input mt-2" maxLength={80} name="size_text" defaultValue={listing.size_text ?? ""} /></label>
      <fieldset className="sm:col-span-2"><legend className="text-sm font-semibold">Home features <span className="font-normal text-muted">(optional)</span></legend><div className="mt-2 flex flex-wrap gap-2">{amenityOptions.map((option) => <label className="cursor-pointer" key={option.value}><input checked={amenities.includes(option.value)} className="peer sr-only" name="amenity" onChange={() => setAmenities((current) => current.includes(option.value) ? current.filter((value) => value !== option.value) : [...current, option.value as AmenityFilter])} type="checkbox" value={option.value} /><span className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-3 py-2 text-sm font-semibold text-muted transition hover:border-brand/50 hover:text-brand-dark peer-checked:border-brand peer-checked:bg-brand-light peer-checked:text-brand-dark peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">{option.label}</span></label>)}</div></fieldset>
      <label className="block text-sm font-semibold sm:col-span-2">Exact street address <span className="font-normal text-muted">(private; not shown to renters)</span><input autoComplete="street-address" className="form-input mt-2" maxLength={300} minLength={4} name="address_line" required defaultValue={addressLine} /></label>
      <label className="block text-sm font-semibold sm:col-span-2">Description <span className="font-normal text-muted">(optional)</span><textarea className="form-input mt-2" maxLength={5000} name="about" defaultValue={listing.about ?? ""} /></label>
      <div className="sm:col-span-2"><div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-sm font-semibold">Home photos</p><p className="mt-1 text-sm leading-5 text-muted">Keep 4–12 JPG, PNG or WebP photos, up to 5 MB each.</p></div><span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand-dark">{items.length} / 12</span></div><div className="mt-3 rounded-2xl border border-dashed border-brand/30 bg-[#F8FAFA] p-4 sm:p-5"><label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold text-brand-dark"><ImagePlus aria-hidden="true" size={18} />Add photos<input ref={photoInput} accept="image/jpeg,image/png,image/webp" className="sr-only" multiple onChange={(event) => addPhotos(Array.from(event.currentTarget.files ?? []))} type="file" /></label><ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{items.map((item, index) => <li className="min-w-0 overflow-hidden rounded-xl border border-line bg-white" key={item.id ?? item.url}><div className="relative aspect-[4/3] bg-brand-light"><Image alt={`Home photo ${index + 1}`} className="object-cover" fill sizes="(max-width: 640px) 45vw, 180px" src={item.url} unoptimized /></div><div className="flex items-center justify-between gap-2 p-2"><span className="truncate text-xs font-medium text-muted">Photo {index + 1}</span><button aria-label={`Remove photo ${index + 1}`} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-danger" onClick={() => removePhoto(index)} type="button"><X aria-hidden="true" size={16} /></button></div></li>)}</ul></div></div>
    </div>
    {progress ? <p aria-live="polite" className="rounded-xl bg-brand-light p-3 text-sm font-semibold text-brand-dark" role="status">Preparing photo {Math.min(progress.complete + 1, progress.total)} of {progress.total}…</p> : null}
    {error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
    <div className="flex flex-wrap gap-3"><button className="min-h-12 rounded-xl bg-brand px-5 py-3 font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60" disabled={busy}>{busy ? "Saving changes…" : "Save listing changes"}</button><Link className="inline-flex min-h-12 items-center rounded-xl border border-line px-5 py-3 font-bold text-brand-dark hover:bg-brand-light" href="/dealer">Cancel</Link></div>
  </form>;
}
