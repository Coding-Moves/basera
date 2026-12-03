import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { EditListingForm } from "@/components/edit-listing-form";
import { requireLister } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { listers } = await requireLister();
  const { id } = await params;
  const supabase = await createClient();
  const dealerIds = listers.map((lister) => lister.profile_id);
  const [{ data: listing }, { data: areas }, { data: privateDetails }, { data: photos }] = await Promise.all([
    supabase.from("listings").select("id, dealer_id, title, type, area_id, rent, advance, beds, baths, size_text, furnishing, amenities, about, status").eq("id", id).in("dealer_id", dealerIds).maybeSingle(),
    supabase.from("areas").select("id, name").order("name"),
    supabase.from("listing_private_details").select("address_line").eq("listing_id", id).maybeSingle(),
    supabase.from("listing_photos").select("id, path, sort").eq("listing_id", id).order("sort"),
  ]);
  if (!listing || !["draft", "active"].includes(listing.status)) notFound();

  const photoItems = (photos ?? []).map((photo) => ({
    ...photo,
    url: supabase.storage.from("listing-photos").getPublicUrl(photo.path).data.publicUrl,
  }));

  return <main className="min-h-screen text-ink"><SiteHeader /><div className="site-shell py-8 sm:py-10"><Link className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline underline-offset-4" href="/dealer">Back to your homes</Link><div className="mt-5 max-w-4xl"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">{listing.status === "active" ? "Active rental" : "Private draft"}</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Edit {listing.title}</h1><p className="mt-3 max-w-2xl leading-7 text-muted">Update this home’s rent, details, neighborhood or photos. Exact street address stays private.</p><EditListingForm addressLine={privateDetails?.address_line ?? ""} areas={areas ?? []} dealerId={listing.dealer_id} listing={listing} photos={photoItems} /></div></div></main>;
}
