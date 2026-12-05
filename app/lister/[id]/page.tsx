import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, BriefcaseBusiness, House, UserRound } from "lucide-react";
import { ListingCard, type ListingCardData } from "@/components/listing-card";
import { SiteHeader } from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { absoluteSiteUrl } from "@/lib/site-url";

type ListerPageProps = { params: Promise<{ id: string }> };

async function getPublicLister(id: string) {
  if (!getSupabasePublicConfig()) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("dealers")
    .select("profile_id, business_name, kind, about, created_at")
    .eq("profile_id", id)
    .eq("status", "approved")
    .maybeSingle();
  return data;
}

export async function generateMetadata({ params }: ListerPageProps): Promise<Metadata> {
  const { id } = await params;
  const lister = await getPublicLister(id);
  if (!lister) return { title: "Property profile | Basera", alternates: { canonical: null }, robots: { index: false, follow: true } };
  const title = `${lister.business_name} | Basera property profile`;
  const description = lister.about?.trim().slice(0, 160) || `${lister.business_name} shares rental homes on Basera.`;
  return {
    title,
    description,
    alternates: { canonical: absoluteSiteUrl(`/lister/${lister.profile_id}`) },
    openGraph: { title, description, type: "profile", url: absoluteSiteUrl(`/lister/${lister.profile_id}`) },
  };
}

export default async function PublicListerPage({ params }: ListerPageProps) {
  const { id } = await params;
  if (!getSupabasePublicConfig()) {
    return <main className="min-h-screen text-ink"><SiteHeader /><div className="site-shell py-16"><h1 className="text-3xl font-bold">Property profiles are being connected</h1></div></main>;
  }

  const supabase = await createClient();
  const { data: lister } = await supabase.from("dealers")
    .select("profile_id, business_name, kind, about, created_at")
    .eq("profile_id", id)
    .eq("status", "approved")
    .maybeSingle();
  if (!lister) notFound();

  const { data: hasVerifiedCnic } = await supabase.rpc("lister_has_verified_cnic", { p_profile_id: id });

  const { data: rows, count } = await supabase.from("active_listings")
    .select("id, dealer_id, title, type, area_id, rent, advance, beds, baths, published_at", { count: "exact" })
    .eq("dealer_id", id)
    .order("published_at", { ascending: false })
    .limit(24);
  const listingIds = (rows ?? []).map((row) => row.id);
  const areaIds = [...new Set((rows ?? []).map((row) => row.area_id))];
  const [{ data: areas }, { data: photos }] = await Promise.all([
    areaIds.length ? supabase.from("areas").select("id, name").in("id", areaIds) : Promise.resolve({ data: [] }),
    listingIds.length ? supabase.from("listing_photos").select("listing_id, path, sort").in("listing_id", listingIds).order("sort") : Promise.resolve({ data: [] }),
  ]);
  const areaNames = new Map((areas ?? []).map((area) => [area.id, area.name]));
  const firstPhoto = new Map<string, string>();
  for (const photo of photos ?? []) {
    if (!firstPhoto.has(photo.listing_id)) firstPhoto.set(photo.listing_id, supabase.storage.from("listing-photos").getPublicUrl(photo.path).data.publicUrl);
  }
  const listings: ListingCardData[] = (rows ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    type: row.type,
    rent: row.rent,
    advance: row.advance,
    beds: row.beds,
    baths: row.baths,
    area: areaNames.get(row.area_id) ?? "Multan",
    photo: firstPhoto.get(row.id) ?? null,
  }));
  const isOwner = lister.kind === "owner";
  const Icon = isOwner ? House : lister.kind === "agency" ? BriefcaseBusiness : UserRound;

  return <main className="min-h-screen text-ink">
    <SiteHeader />
    <div className="site-shell pb-16 pt-8 sm:pt-12">
      <section className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
        <div className="relative isolate overflow-hidden bg-brand px-6 py-8 text-white sm:px-10 sm:py-12">
          <div aria-hidden="true" className="absolute -right-16 -top-24 size-80 rounded-full border border-white/10" />
          <div className="relative flex flex-wrap items-start justify-between gap-5">
            <div className="flex min-w-0 items-start gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10 text-accent"><Icon aria-hidden="true" size={26} /></span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-white/70">{isOwner ? "P1 · Homeowner" : lister.kind === "agency" ? "Property agency" : "P2 · Property dealer"}</p>
                <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight sm:text-4xl">{lister.business_name}</h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80">{lister.about || (isOwner ? "A local homeowner sharing a rental home on Basera." : "A local property business sharing rental homes on Basera.")}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs font-semibold text-white/90"><BadgeCheck aria-hidden="true" size={15} /> Public Basera profile</span>
              {hasVerifiedCnic ? <span className="inline-flex items-center gap-2 rounded-full bg-emerald-300/20 px-3 py-2 text-xs font-semibold text-emerald-50"><BadgeCheck aria-hidden="true" size={15} /> CNIC document checked</span> : null}
            </div>
          </div>
          <div className="relative mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-5 text-sm text-white/80">
            <span className="inline-flex items-center gap-2"><House aria-hidden="true" size={16} /> {count ?? listings.length} active {(count ?? listings.length) === 1 ? "home" : "homes"}</span>
            <span>On Basera since {new Date(lister.created_at).toLocaleDateString("en-PK", { month: "long", year: "numeric" })}</span>
          </div>
        </div>
        <div className="p-6 sm:p-9">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Available to rent</p><h2 className="mt-2 text-2xl font-extrabold">Homes from this profile</h2></div>
            <p className="text-sm text-muted">Contact details are shared through each home’s enquiry and visit options.</p>
          </div>
          {listings.length ? <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{listings.map((listing, index) => <ListingCard key={listing.id} listing={listing} priority={index === 0} />)}</div> : <div className="mt-6 rounded-2xl border border-dashed border-line p-7 text-sm leading-6 text-muted">This profile has no active homes available right now.</div>}
          {(count ?? 0) > listings.length ? <p className="mt-5 text-center text-sm text-muted">Showing the newest {listings.length} homes.</p> : null}
        </div>
      </section>
    </div>
  </main>;
}
