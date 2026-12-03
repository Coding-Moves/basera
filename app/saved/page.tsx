import { SiteHeader } from "@/components/site-header";
import { ListingCard, type ListingCardData } from "@/components/listing-card";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function SavedPage() {
  const { user } = await requireRole("tenant");
  const supabase = await createClient();
  const { data: saved } = await supabase.from("saved_listings").select("listing_id").eq("tenant_id", user.id).order("created_at", { ascending: false });
  const ids = (saved ?? []).map((row) => row.listing_id);
  const { data: rows } = ids.length ? await supabase.from("active_listings").select("id, title, type, area_id, rent, advance, beds, baths, published_at").in("id", ids) : { data: [] };
  const areaIds = [...new Set((rows ?? []).map((row) => row.area_id))];
  const [{ data: areas }, { data: photos }] = await Promise.all([
    areaIds.length ? supabase.from("areas").select("id, name").in("id", areaIds) : Promise.resolve({ data: [] }),
    ids.length ? supabase.from("listing_photos").select("listing_id, path, sort").in("listing_id", ids).order("sort") : Promise.resolve({ data: [] }),
  ]);
  const areaNames = new Map((areas ?? []).map((area) => [area.id, area.name]));
  const photoUrls = new Map<string, string>();
  for (const photo of photos ?? []) if (!photoUrls.has(photo.listing_id)) photoUrls.set(photo.listing_id, supabase.storage.from("listing-photos").getPublicUrl(photo.path).data.publicUrl);
  const listings: ListingCardData[] = (rows ?? []).map((row) => ({ ...row, area: areaNames.get(row.area_id) ?? "Multan", photo: photoUrls.get(row.id) ?? null, saved: true }));
  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell py-10"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Your renter account</p><h1 className="mt-2 text-3xl font-extrabold">Saved homes</h1></div><RealtimeRefresh tables={["listings"]}/></div>{listings.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{listings.map((listing) => <ListingCard key={listing.id} listing={listing}/>)}</div> : <div className="rounded-3xl border border-dashed border-line bg-white/70 p-10 text-center"><h2 className="text-lg font-bold">No saved homes yet</h2><p className="mt-2 text-sm text-muted">Save a home from its details page and it will show up here.</p></div>}</div></main>;
}
