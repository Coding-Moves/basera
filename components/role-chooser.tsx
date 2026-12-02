"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function RoleChooser() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function choose(role: "tenant" | "dealer") {
    setBusy(true);
    setError("");
    const { error: chooseError } = await createClient().rpc("set_initial_role", { p_role: role });
    setBusy(false);
    if (chooseError) return setError(chooseError.message);
    router.replace(role === "tenant" ? "/" : "/dealer/onboarding");
    router.refresh();
  }

  return <div className="mt-8 grid gap-4 sm:grid-cols-2"><button className="rounded-3xl border border-line bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand" disabled={busy} onClick={() => choose("tenant")}><span className="text-3xl" aria-hidden="true">⌂</span><span className="mt-4 block text-xl font-bold">I’m looking for a home</span><span className="mt-2 block text-sm leading-6 text-muted">Browse places, save listings and request a visit.</span></button><button className="rounded-3xl border border-line bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand" disabled={busy} onClick={() => choose("dealer")}><span className="text-3xl" aria-hidden="true">⌑</span><span className="mt-4 block text-xl font-bold">I own or manage homes</span><span className="mt-2 block text-sm leading-6 text-muted">Create an owner/dealer profile and add rental listings.</span></button>{error ? <p className="sm:col-span-2 text-sm text-danger" role="alert">{error}</p> : null}{busy ? <p className="sm:col-span-2 text-sm text-muted" role="status">Saving your choice…</p> : null}</div>;
}
