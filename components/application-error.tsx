"use client";

import Link from "next/link";
import { useEffect } from "react";

export function ApplicationError({ error, reset }: {
  error?: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (!error || !process.env.NEXT_PUBLIC_SENTRY_DSN) return;
    void import("@sentry/nextjs").then((Sentry) => {
      Sentry.captureException(error);
      Sentry.logger.error("app.error_boundary.triggered", {
        error_digest: error.digest ?? "unavailable",
      });
    });
  }, [error]);

  return <main className="grid min-h-[70vh] place-items-center px-5 py-14 text-ink">
    <section aria-labelledby="application-error-title" className="w-full max-w-xl rounded-3xl border border-line bg-white p-7 text-center shadow-sm sm:p-10">
      <p className="text-xs font-bold uppercase tracking-[0.15em] text-brand">Basera</p>
      <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl" id="application-error-title">This page hit a problem</h1>
      <p className="mt-3 leading-7 text-muted">Try loading the page again, or return to home.</p>
      {error?.digest ? <p className="mt-3 text-xs text-muted">Reference: {error.digest}</p> : null}
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <button className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" onClick={reset} type="button">Try again</button>
        <Link className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line px-5 py-3 text-sm font-bold text-brand-dark hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" href="/">Go to home</Link>
      </div>
    </section>
  </main>;
}
