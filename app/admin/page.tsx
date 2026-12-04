import { SiteHeader } from "@/components/site-header";
import { DealerReviewButtons } from "@/components/dealer-review-buttons";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: dealers } = await supabase.from("dealers").select("profile_id, business_name, kind, status, about, created_at").order("created_at", { ascending: true });
  const pendingDealers = (dealers ?? []).filter((dealer) => dealer.status === "pending");
  const [{ data: documents }, { data: profiles }] = pendingDealers.length ? await Promise.all([
    supabase.from("lister_verification_documents").select("dealer_id, storage_path").in("dealer_id", pendingDealers.map((dealer) => dealer.profile_id)),
    supabase.from("profiles").select("id, phone").in("id", pendingDealers.map((dealer) => dealer.profile_id)),
  ]) : [{ data: [] }, { data: [] }];
  const documentByDealer = new Map((documents ?? []).map((document) => [document.dealer_id, document.storage_path]));
  const phoneByProfile = new Map((profiles ?? []).map((profile) => [profile.id, profile.phone]));
  const previews = await Promise.all(pendingDealers.map(async (dealer) => {
    const path = documentByDealer.get(dealer.profile_id);
    if (!path) return [dealer.profile_id, null] as const;
    const { data, error } = await supabase.storage.from("verification-docs").createSignedUrl(path, 300);
    return [dealer.profile_id, error ? null : data.signedUrl] as const;
  }));
  const previewByDealer = new Map(previews);

  return <main className="min-h-screen text-ink"><SiteHeader/><div className="site-shell py-10"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Administration</p><h1 className="mt-2 text-3xl font-extrabold">Lister profile reviews</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Review each lister’s contact details and private CNIC image before approval. Only administrator accounts can access this page.</p><div className="mt-7 grid gap-3">{dealers?.length ? dealers.map((dealer) => { const previewUrl = previewByDealer.get(dealer.profile_id); const hasDocument = Boolean(documentByDealer.get(dealer.profile_id)); return <article className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5" key={dealer.profile_id}><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{dealer.business_name}</h2><span className="rounded-full bg-brand-light px-2.5 py-1 text-xs font-bold capitalize text-brand-dark">{dealer.status}</span></div><p className="mt-1 text-sm capitalize text-muted">{dealer.kind} · Joined {new Date(dealer.created_at).toLocaleDateString("en-PK")}</p>{phoneByProfile.get(dealer.profile_id) ? <a className="mt-2 inline-block text-sm font-semibold text-brand underline underline-offset-2" href={`tel:${phoneByProfile.get(dealer.profile_id)}`}>{phoneByProfile.get(dealer.profile_id)}</a> : <p className="mt-2 text-sm text-muted">No phone number added</p>}{dealer.about ? <p className="mt-2 max-w-xl text-sm text-muted">{dealer.about}</p> : null}{dealer.status === "pending" ? previewUrl ? <a className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-line px-3 py-2 text-sm font-bold text-brand-dark hover:bg-brand-light" href={previewUrl} rel="noreferrer" target="_blank">View private CNIC photo</a> : <p className="mt-3 text-sm font-semibold text-amber-800">{hasDocument ? "CNIC photo could not be opened; refresh to retry." : "CNIC photo required before approval."}</p> : null}</div>{dealer.status === "pending" ? <DealerReviewButtons dealerId={dealer.profile_id} verificationReady={Boolean(previewUrl)}/> : null}</article>; }) : <p className="rounded-2xl border border-dashed border-line p-6 text-sm text-muted">No lister profiles are awaiting review.</p>}</div></div></main>;
}
