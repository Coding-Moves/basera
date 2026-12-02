import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import { getProfile, requireUser } from "@/lib/auth";
import { RoleChooser } from "@/components/role-chooser";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const user = await requireUser("/welcome");
  const profile = await getProfile(user.id);
  if (profile?.role === "tenant") redirect("/");
  if (profile?.role === "dealer") redirect("/dealer/onboarding");
  if (profile?.role === "admin") redirect("/admin");
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  const confirmed = Boolean(authData.user?.email_confirmed_at);
  return <main className="min-h-screen text-ink"><SiteHeader /><div className="site-shell py-12"><div className="mx-auto max-w-3xl"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Start here</p><h1 className="mt-3 text-4xl font-extrabold tracking-tight">How will you use Basera?</h1><p className="mt-3 max-w-xl leading-7 text-muted">Choose a path for this account. You can browse homes as a renter, or set up an owner/dealer profile to add properties.</p>{confirmed ? <RoleChooser /> : <div className="mt-8 rounded-2xl border border-line bg-white p-5"><h2 className="font-bold">Confirm your email first</h2><p className="mt-2 text-sm leading-6 text-muted">Use the confirmation link we sent to {user.email}. Then sign in to choose your account type.</p><Link className="mt-4 inline-flex rounded-xl bg-brand px-4 py-2 font-bold text-white" href="/login">Back to sign in</Link></div>}</div></div></main>;
}
