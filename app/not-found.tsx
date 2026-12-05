import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This Basera page could not be found. Browse current rental homes in Multan.",
  alternates: { canonical: null },
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return <main className="min-h-screen text-ink">
    <SiteHeader />
    <section aria-labelledby="not-found-title" className="site-shell grid min-h-[65vh] place-items-center py-12 text-center">
      <div className="max-w-xl rounded-3xl border border-line bg-white p-7 shadow-sm sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-brand">404 · Home not found</p>
        <h1 className="mt-3 text-3xl font-extrabold" id="not-found-title">We couldn’t find that page</h1>
        <p className="mt-3 leading-7 text-muted">The link may be out of date, or the page may have moved. Browse current rental homes to keep looking.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" href="/search">Browse homes</Link>
          <Link className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line px-5 py-3 text-sm font-bold text-brand-dark hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" href="/">Go to home</Link>
        </div>
      </div>
    </section>
    <SiteFooter />
  </main>;
}
