import { SiteHeader } from "@/components/site-header";
import { DealerReviewButtons } from "@/components/dealer-review-buttons";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: dealers } = await supabase.from("dealers").select("profile_id, business_name, kind, status, about, created_at").order("created_at", { ascending: true });
  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell py-10"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Administration</p><h1 className="mt-2 text-3xl font-extrabold">Owner and dealer reviews</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Approving a profile enables the existing database workflow to publish its listings. This route is restricted to accounts whose role is already admin.</p><div className="mt-7 grid gap-3">{dealers?.length ? dealers.map((dealer) => <article className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5" key={dealer.profile_id}><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{dealer.business_name}</h2><span className="rounded-full bg-brand-light px-2.5 py-1 text-xs font-bold capitalize text-brand-dark">{dealer.status}</span></div><p className="mt-1 text-sm capitalize text-muted">{dealer.kind} · Joined {new Date(dealer.created_at).toLocaleDateString("en-PK")}</p>{dealer.about ? <p className="mt-2 max-w-xl text-sm text-muted">{dealer.about}</p> : null}</div>{dealer.status === "pending" ? <DealerReviewButtons dealerId={dealer.profile_id}/> : null}</article>) : <p className="rounded-2xl border border-dashed border-line p-6 text-sm text-muted">No owner/dealer profiles are awaiting review.</p>}</div></div></main>;
}
