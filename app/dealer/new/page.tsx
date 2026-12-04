import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { NewListingForm } from "@/components/new-listing-form";
import { createClient } from "@/lib/supabase/server";
import { requireLister } from "@/lib/auth";

export default async function NewListingPage() {
  const { listers } = await requireLister();
  const supabase = await createClient();
  const [{ data: areas }] = await Promise.all([
    supabase.from("areas").select("id, name").order("name"),
  ]);
  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell py-10"><Link className="text-sm font-semibold text-brand underline underline-offset-4" href="/dealer">Back to my rental homes</Link><div className="mt-6 max-w-3xl"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">New rental listing</p><h1 className="mt-3 text-4xl font-extrabold tracking-tight">Add a rental home</h1><p className="mt-3 leading-7 text-muted">Add the home’s location, rent and photos in three short steps. Renters won’t see your exact street address.</p><div className="mt-5 rounded-2xl border border-brand/10 bg-brand-light p-4 text-sm leading-6 text-brand-dark"><strong>What you’ll need:</strong> the neighborhood, monthly rent, private street address, and 4–12 clear photos of the actual home. You can save privately while your profile is under review.</div><NewListingForm areas={areas ?? []} listers={listers}/></div></div></main>;
}
