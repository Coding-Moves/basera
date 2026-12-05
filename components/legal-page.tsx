import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export function LegalPage({ title, intro, children }: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();

  return <main className="min-h-screen text-ink">
    <SiteHeader />
    <article className="site-shell max-w-4xl py-10 sm:py-14">
      <p className="text-xs font-bold uppercase tracking-[0.15em] text-brand">Basera policies</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-4 max-w-3xl leading-7 text-muted">{intro}</p>
      <p className="mt-3 text-sm text-muted">Last updated 5 December 2026</p>
      {!supportEmail ? <p className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950" role="status">Basera’s support email has not been configured yet. A monitored contact address must be published before public launch.</p> : null}
      <div className="mt-8 space-y-8 leading-7 text-muted [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
        {children}
      </div>
      <section aria-labelledby="policy-contact-title" className="mt-10 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <h2 className="font-bold text-ink" id="policy-contact-title">Contact Basera</h2>
        {supportEmail ? <p className="mt-2">For questions about this policy or your account, email <a className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-2" href={`mailto:${supportEmail}`}>{supportEmail}</a>.</p> : <p className="mt-2">The team’s monitored contact address will appear here before launch.</p>}
      </section>
    </article>
    <SiteFooter />
  </main>;
}
