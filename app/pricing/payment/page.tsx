import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clock3, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/site/Footer";
import { Navbar } from "@/components/site/Navbar";
import { formatMonthlyPrice, getPaidPlan } from "@/lib/pricing-plans";

export const metadata: Metadata = {
  title: "Payment setup | Basera",
  description: "Basera payment methods are being prepared. No payment is collected on this page.",
};

type PaymentPageProps = {
  searchParams: Promise<{ plan?: string | string[] }>;
};

export default async function PricingPaymentPage({ searchParams }: PaymentPageProps) {
  const params = await searchParams;
  const planCode = Array.isArray(params.plan) ? params.plan[0] : params.plan;
  const plan = getPaidPlan(planCode);

  return (
    <main className="min-h-screen overflow-clip bg-page text-ink">
      <Navbar />
      <section aria-labelledby="payment-heading" className="flex min-h-[70vh] items-center bg-white/60 py-20 pt-32 sm:pt-36">
        <div className="site-content w-full">
          <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-white p-6 shadow-[0_18px_50px_rgba(11,77,62,0.08)] sm:p-10">
            <div className="grid size-12 place-items-center rounded-2xl bg-accent/20 text-brand-dark">
              <Clock3 aria-hidden="true" size={23} />
            </div>
            <p className="eyebrow mt-6">Payment setup in progress</p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl" id="payment-heading">
              {plan ? `${plan.name} is not available to buy yet.` : "Basera payments are coming soon."}
            </h1>
            {plan ? (
              <p className="mt-4 text-base leading-7 text-muted">
                You selected {plan.name} at {formatMonthlyPrice(plan.monthlyPrice)} per month. This is the planned price; payment methods are still being set up.
              </p>
            ) : (
              <p className="mt-4 text-base leading-7 text-muted">Choose a paid plan on the pricing page to see its current planned price and availability.</p>
            )}
            <div className="mt-7 flex items-start gap-3 rounded-2xl border border-line bg-page p-4 text-sm leading-6 text-muted">
              <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-brand" size={19} />
              <p>No payment is taken, and your account is not changed. Keep using the free Starter plan until Basera announces that paid plans are ready.</p>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white transition hover:bg-brand-dark" href="/pricing">
                <ArrowLeft aria-hidden="true" size={17} /> Back to plans
              </Link>
              <Link className="inline-flex min-h-12 items-center rounded-xl border border-line px-5 text-sm font-bold text-brand-dark transition hover:bg-page" href="/dealer/onboarding">
                Start free instead
              </Link>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
