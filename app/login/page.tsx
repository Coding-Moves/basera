import { AuthForm } from "@/components/auth-form";
import { SiteHeader } from "@/components/site-header";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const configured = Boolean(getSupabasePublicConfig());
  return <main className="min-h-screen text-ink"><SiteHeader /><div className="site-shell grid min-h-[75vh] place-items-center py-8"><div className="w-full max-w-md">{configured ? <AuthForm confirmationError={error === "confirmation"} nextPath={safeNextPath(next)} /> : <section className="rounded-3xl border border-line bg-white p-8"><h1 className="text-2xl font-bold">Sign-in is being connected</h1><p className="mt-3 text-sm leading-6 text-muted">The Supabase project URL and public key are not configured for this deployment yet.</p></section>}</div></div></main>;
}
