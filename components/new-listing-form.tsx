"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type Area = Pick<Database["public"]["Tables"]["areas"]["Row"], "id" | "name">;
const propertyTypes: Database["public"]["Enums"]["property_type"][] = ["house", "portion", "flat", "room", "hostel"];

export function NewListingForm({ areas, approved }: { areas: Area[]; approved: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const files = form.getAll("photos").filter((value): value is File => value instanceof File && value.size > 0);
    if (files.length < 4 || files.length > 12) { setBusy(false); return setError("Add between 4 and 12 photos. Your listing needs at least four photos before it can be published."); }
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (files.some((file) => !allowedTypes.has(file.type) || file.size > 5 * 1024 * 1024)) { setBusy(false); return setError("Use JPG, PNG or WebP photos up to 5 MB each."); }

    const supabase = createClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) { setBusy(false); return setError("Sign in again to save your listing."); }
    const { data: listing, error: listingError } = await supabase.from("listings").insert({
      dealer_id: auth.user.id,
      title: String(form.get("title") ?? "").trim(),
      type: String(form.get("type")) as Database["public"]["Enums"]["property_type"],
      area_id: String(form.get("area_id") ?? ""),
      rent: Number(form.get("rent")),
      advance: Number(form.get("advance") || 0),
      beds: Number(form.get("beds") || 0),
      baths: Number(form.get("baths") || 0),
      size_text: String(form.get("size_text") ?? "").trim() || null,
      about: String(form.get("about") ?? "").trim() || null,
      status: "draft",
    }).select("id").single();
    if (listingError || !listing) { setBusy(false); return setError(listingError?.message ?? "Could not create this draft."); }

    const { error: addressError } = await supabase.from("listing_private_details").insert({
      listing_id: listing.id,
      address_line: String(form.get("address_line") ?? "").trim(),
    });
    if (addressError) { await supabase.from("listings").delete().eq("id", listing.id); setBusy(false); return setError(addressError.message); }

    const paths: string[] = [];
    for (const [index, file] of files.entries()) {
      const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
      const path = `${auth.user.id}/${listing.id}/${String(index).padStart(2, "0")}-${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("listing-photos").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        if (paths.length) await supabase.storage.from("listing-photos").remove(paths);
        await supabase.from("listings").delete().eq("id", listing.id);
        setBusy(false);
        return setError(uploadError.message);
      }
      paths.push(path);
    }
    const { error: photoError } = await supabase.from("listing_photos").insert(paths.map((path, sort) => ({ listing_id: listing.id, path, sort })));
    if (photoError) {
      await supabase.storage.from("listing-photos").remove(paths);
      await supabase.from("listings").delete().eq("id", listing.id);
      setBusy(false);
      return setError(photoError.message);
    }

    if (approved) {
      const { error: publishError } = await supabase.rpc("publish_listing", { p_listing_id: listing.id });
      if (publishError) {
        setBusy(false);
        router.replace(`/dealer?notice=${encodeURIComponent("Your listing is saved as a draft: " + publishError.message)}`);
        router.refresh();
        return;
      }
    }
    setBusy(false);
    router.replace("/dealer?created=1");
    router.refresh();
  }

  return <form className="mt-7 space-y-5 rounded-3xl border border-line bg-white p-6 shadow-sm" onSubmit={submit}>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold sm:col-span-2">Listing title<input className="form-input mt-2" maxLength={160} minLength={8} name="title" placeholder="Sunny two-bedroom home near Bosan Road" required /></label>
      <label className="text-sm font-semibold">Property type<select className="form-input mt-2" name="type">{propertyTypes.map((type) => <option className="capitalize" key={type} value={type}>{type}</option>)}</select></label>
      <label className="text-sm font-semibold">Area<select className="form-input mt-2" name="area_id" required><option value="">Choose an area</option>{areas.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}</select></label>
      <label className="text-sm font-semibold">Monthly rent (Rs)<input className="form-input mt-2" min={1} name="rent" required type="number" /></label>
      <label className="text-sm font-semibold">Advance (Rs)<input className="form-input mt-2" min={0} name="advance" type="number" defaultValue={0} /></label>
      <label className="text-sm font-semibold">Bedrooms<input className="form-input mt-2" min={0} name="beds" type="number" defaultValue={0} /></label>
      <label className="text-sm font-semibold">Bathrooms<input className="form-input mt-2" min={0} name="baths" type="number" defaultValue={0} /></label>
      <label className="text-sm font-semibold">Size (optional)<input className="form-input mt-2" maxLength={80} name="size_text" placeholder="5 marla" /></label>
      <label className="text-sm font-semibold sm:col-span-2">Exact street address <span className="font-normal text-muted">(kept private)</span><input autoComplete="street-address" className="form-input mt-2" maxLength={300} minLength={4} name="address_line" required /></label>
      <label className="text-sm font-semibold sm:col-span-2">Description<textarea className="form-input mt-2 min-h-28" maxLength={5000} name="about" /></label>
      <label className="text-sm font-semibold sm:col-span-2">Photos <span className="font-normal text-muted">(4–12 JPG, PNG or WebP files; max 5 MB each)</span><input accept="image/jpeg,image/png,image/webp" className="form-input mt-2" multiple name="photos" required type="file" /></label>
    </div>
    {!approved ? <p className="rounded-2xl bg-brand-light p-4 text-sm leading-6 text-brand-dark">Your owner/dealer profile is awaiting approval. This will be saved as a private draft and can be published after review.</p> : null}
    {error ? <p className="text-sm text-danger" role="alert">{error}</p> : null}
    <button className="rounded-xl bg-brand px-5 py-3 font-bold text-white disabled:opacity-60" disabled={busy}>{busy ? "Saving your home…" : approved ? "Save and publish listing" : "Save private draft"}</button>
  </form>;
}
