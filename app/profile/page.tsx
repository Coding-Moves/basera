import Link from "next/link";
import { BadgeCheck, CalendarCheck2, Eye, House, MessageCircle, UserRound } from "lucide-react";
import { ProfileEditForm } from "@/components/profile-edit-form";
import { CnicDocumentForm } from "@/components/cnic-document-form";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { SiteHeader } from "@/components/site-header";
import { getListerContexts, getProfile, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CnicVerificationResult } from "@/lib/kyc/types";

/* eslint-disable @next/next/no-img-element -- CNIC portraits use short-lived private URLs and must not pass through an image proxy. */

export const dynamic = "force-dynamic";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-PK", { dateStyle: "medium" });
}

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const supabase = await createClient();
  const [profile, listers, ownListerResult, verificationResult] = await Promise.all([
    getProfile(user.id),
    getListerContexts(user.id),
    supabase.from("dealers").select("business_name, kind, status, about, created_at").eq("profile_id", user.id).maybeSingle(),
    supabase.from("cnic_verifications").select("cnic_number, full_name, father_name, date_of_birth, gender, current_address, permanent_address, front_storage_path, back_storage_path, portrait_storage_path").eq("profile_id", user.id).maybeSingle(),
  ]);
  const ownLister = ownListerResult.data;
  const { data: ownCnicDocument } = await supabase.from("lister_verification_documents").select("storage_path").eq("dealer_id", user.id).maybeSingle();
  let initialVerification: CnicVerificationResult | null = null;
  const verification = verificationResult.data;
  if (verification) {
    const { data: portrait } = await supabase.storage.from("verification-docs").createSignedUrl(verification.portrait_storage_path, 3600);
    if (portrait?.signedUrl) {
      initialVerification = {
        frontStoragePath: verification.front_storage_path,
        backStoragePath: verification.back_storage_path,
        portraitStoragePath: verification.portrait_storage_path,
        portraitUrl: portrait.signedUrl,
        fields: {
          cnicNumber: verification.cnic_number,
          fullName: verification.full_name ?? "",
          fatherName: verification.father_name ?? "",
          dateOfBirth: verification.date_of_birth ?? "",
          gender: verification.gender ?? "",
          currentAddress: verification.current_address ?? "",
          permanentAddress: verification.permanent_address ?? "",
        },
      };
    }
  }
  const dealerIds = [...new Set(listers.map((lister) => lister.profile_id))];
  const [{ data: listings }, { data: visits }, { data: enquiries }] = await Promise.all([
    dealerIds.length ? supabase.from("listings").select("id, title, status, views, created_at, published_at").in("dealer_id", dealerIds).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
    dealerIds.length ? supabase.from("visits").select("id, listing_id, status, created_at").in("dealer_id", dealerIds).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
    dealerIds.length ? supabase.from("enquiries").select("id, listing_id, kind, created_at").in("dealer_id", dealerIds).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);

  const allListings = listings ?? [];
  const allVisits = visits ?? [];
  const allEnquiries = enquiries ?? [];
  const listingTitles = new Map(allListings.map((listing) => [listing.id, listing.title]));
  const totalViews = allListings.reduce((sum, listing) => sum + Number(listing.views ?? 0), 0);
  const stats = [
    { label: "Homes listed", value: allListings.length, note: "All current and past listings", icon: House, href: "/dealer" },
    { label: "Live homes", value: allListings.filter((listing) => listing.status === "active").length, note: "Visible in renter search", icon: Eye, href: "/dealer" },
    { label: "Marked rented", value: allListings.filter((listing) => listing.status === "rented").length, note: "Listings marked rented", icon: BadgeCheck, href: "/dealer" },
    { label: "Listing views", value: totalViews.toLocaleString("en-PK"), note: "Views recorded across your homes", icon: Eye, href: "/dealer" },
    { label: "Visit requests", value: allVisits.length, note: `${allVisits.filter((visit) => visit.status === "done").length} marked complete`, icon: CalendarCheck2, href: "/dealer/enquiries" },
    { label: "Contact requests", value: allEnquiries.length, note: "Calls, WhatsApp and follow-ups", icon: MessageCircle, href: "/dealer/enquiries" },
  ];
  const activity = [
    ...allListings.flatMap((listing) => [
      { id: `listing-${listing.id}`, date: listing.created_at, title: "Home added", detail: `${listing.title} · ${listing.status}`, icon: House, href: listing.status === "active" || listing.status === "draft" ? `/dealer/listings/${listing.id}/edit` : "/dealer", linkLabel: listing.status === "active" || listing.status === "draft" ? "Edit listing" : "Open listings" },
      ...(listing.published_at ? [{ id: `published-${listing.id}`, date: listing.published_at, title: "Home published", detail: listing.title, icon: BadgeCheck, href: listing.status === "active" || listing.status === "draft" ? `/dealer/listings/${listing.id}/edit` : "/dealer", linkLabel: listing.status === "active" || listing.status === "draft" ? "Edit listing" : "Open listings" }] : []),
    ]),
    ...allVisits.map((visit) => ({ id: `visit-${visit.id}`, date: visit.created_at, title: "Visit request", detail: `${listingTitles.get(visit.listing_id) ?? "Rental home"} · ${visit.status}`, icon: CalendarCheck2, href: "/dealer/enquiries", linkLabel: "Open visit requests" })),
    ...allEnquiries.map((enquiry) => ({ id: `enquiry-${enquiry.id}`, date: enquiry.created_at, title: "Contact request", detail: `${listingTitles.get(enquiry.listing_id) ?? "Rental home"} · ${enquiry.kind}`, icon: MessageCircle, href: "/dealer/enquiries", linkLabel: "Open contact requests" })),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  const displayName = profile?.full_name || user.email?.split("@")[0] || "Your Basera account";
  const accountLevel = ownLister?.kind === "owner"
    ? "P1 · Homeowner"
    : ownLister
      ? "P2 · Property dealer"
      : listers.length
        ? "P2 · Property team member"
        : "P0 · Simple account";
  return <main className="min-h-screen text-ink">
    <SiteHeader />
    <div className="site-shell pb-16 pt-8 sm:pt-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Your Basera account</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Profile and activity</h1>
          <p className="mt-2 text-muted">Update your details and see what has happened with your homes.</p>
        </div>
        <RealtimeRefresh tables={["listings", "visits", "enquiries"]} />
      </div>

      <section aria-label="Account profile" className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-7">
          <div className="flex items-center gap-4">
            {initialVerification ? <img alt="CNIC portrait stored privately" className="size-14 shrink-0 rounded-2xl object-cover" src={initialVerification.portraitUrl} /> : <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-light text-brand-dark"><UserRound aria-hidden="true" size={25} /></span>}
            <div className="min-w-0"><h2 className="truncate text-xl font-extrabold">{displayName}</h2><p className="truncate text-sm text-muted">{user.email}</p><div className="mt-2 flex flex-wrap gap-2"><span className="inline-flex rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand-dark">{accountLevel}</span>{ownLister && initialVerification ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800"><BadgeCheck aria-hidden="true" size={14} /> CNIC verified</span> : null}</div></div>
          </div>
          <div className="mt-6 border-t border-line pt-6">
            <h2 className="mb-4 font-bold">Edit your details</h2>
            <ProfileEditForm about={ownLister?.about ?? ""} businessName={ownLister?.business_name ?? ""} canEditBusiness={Boolean(ownLister)} fullName={profile?.full_name ?? ""} kind={ownLister?.kind ?? null} phone={profile?.phone ?? ""} />
          </div>
          {ownLister ? <div className="mt-6 border-t border-line pt-6"><CnicDocumentForm currentPath={ownCnicDocument?.storage_path ?? null} initialVerification={initialVerification} /></div> : null}
        </div>

        <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">{ownLister?.kind === "owner" ? "Homeowner activity" : "Dealer activity"}</p><h2 className="mt-2 text-xl font-extrabold">Your home performance</h2></div>
            {listers.length ? <div className="flex flex-wrap gap-3"><Link className="text-sm font-bold text-brand underline underline-offset-4" href="/dealer">Open listings dashboard</Link>{ownLister?.status === "approved" ? <Link className="text-sm font-bold text-brand underline underline-offset-4" href={`/lister/${user.id}`}>View public profile</Link> : null}</div> : null}
          </div>
          {ownLister ? <p className="mt-2 text-sm text-muted">{ownLister.business_name} · {ownLister.kind} profile · {ownLister.status} · since {formatDate(ownLister.created_at)}</p> : listers.length ? <p className="mt-2 text-sm text-muted">Stats include the lister accounts you can manage.</p> : <p className="mt-2 text-sm text-muted">List a home to see listing and renter activity here.</p>}
          {listers.length ? <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{stats.map(({ label, value, note, icon: Icon, href }) => <Link className="group rounded-2xl bg-page p-4 transition hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2" href={href} key={label}><div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-muted group-hover:text-brand-dark">{label}</span><Icon aria-hidden="true" className="text-brand" size={18} /></div><p className="mt-3 text-2xl font-extrabold tabular-nums">{value}</p><p className="mt-1 text-xs leading-5 text-muted">{note}</p><span className="sr-only">Open {label.toLowerCase()}</span></Link>)}</div> : <Link className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-accent px-4 text-sm font-bold text-ink transition hover:brightness-95" href="/dealer/onboarding">List a home</Link>}
          {listers.length ? <p className="mt-4 text-xs leading-5 text-muted">These are activity counts from Basera records. “Marked rented” and “marked complete” reflect the current status saved on each record.</p> : null}
        </div>
      </section>

      {listers.length ? <section className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-7">
          <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Your portfolio</p><h2 className="mt-2 text-xl font-extrabold">Home records</h2></div><span className="text-sm text-muted">{allListings.length} total</span></div>
          {allListings.length ? <ul className="mt-4 divide-y divide-line">{allListings.map((listing) => {
            const canEdit = listing.status === "active" || listing.status === "draft";
            const href = canEdit ? `/dealer/listings/${listing.id}/edit` : "/dealer";
            const actionLabel = canEdit ? "Edit listing" : "Open listings";
            return <li className="flex flex-wrap items-center justify-between gap-3 py-4" key={listing.id}><Link aria-label={`${actionLabel}: ${listing.title}`} className="group min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2" href={href}><p className="font-bold group-hover:text-brand-dark">{listing.title}</p><p className="mt-1 text-sm text-muted">Added {formatDate(listing.created_at)}{listing.published_at ? ` · Published ${formatDate(listing.published_at)}` : ""}<span className="ml-2 font-semibold text-brand underline underline-offset-2">{actionLabel}</span></p></Link><span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold capitalize text-brand-dark">{listing.status}</span></li>;
          })}</ul> : <p className="mt-4 rounded-2xl border border-dashed border-line p-5 text-sm text-muted">No homes listed yet.</p>}
        </div>
        <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Recent events</p><h2 className="mt-2 text-xl font-extrabold">Account history</h2>
          {activity.length ? <ol className="mt-4 divide-y divide-line">{activity.map(({ id, date, title, detail, icon: Icon, href, linkLabel }) => <li className="py-3" key={id}><Link aria-label={`${linkLabel}: ${title}, ${detail}`} className="flex gap-3 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2" href={href}><span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-brand-light text-brand"><Icon aria-hidden="true" size={17} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="mt-0.5 block break-words text-sm text-muted">{detail}</span><time className="mt-1 block text-xs text-muted" dateTime={date}>{formatDate(date)}</time><span className="mt-1 block text-xs font-semibold text-brand underline underline-offset-2">{linkLabel}</span></span></Link></li>)}</ol> : <p className="mt-4 rounded-2xl border border-dashed border-line p-5 text-sm text-muted">Listing, visit and contact activity will appear here.</p>}
        </div>
      </section> : null}
    </div>
  </main>;
}
