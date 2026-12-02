import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { NewListingForm } from "@/components/new-listing-form";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export default async function NewListingPage() {
  const { user } = await requireRole("dealer");
  const supabase = await createClient();
  const [{ data: dealer }, { data: areas }] = await Promise.all([
    supabase.from("dealers").select("status").eq("profile_id", user.id).maybeSingle(),
    supabase.from("areas").select("id, name").order("name"),
  ]);
  if (!dealer) redirect("/dealer/onboarding");
  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell py-10"><Link className="text-sm font-semibold text-brand underline underline-offset-4" href="/dealer">Back to dashboard</Link><div className="mt-6 max-w-3xl"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">New rental listing</p><h1 className="mt-3 text-4xl font-extrabold tracking-tight">Add a home</h1><p className="mt-3 leading-7 text-muted">Set the rent, neighborhood, features and photos. Your exact street address stays private.</p><NewListingForm areas={areas ?? []} approved={dealer.status === "approved"}/></div></div></main>;
}
