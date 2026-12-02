"use client";

import { ArrowRight, Building2, House } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function RoleChooser() {
  const router = useRouter();
  const [busyRole, setBusyRole] = useState<"tenant" | "dealer" | null>(null);
  const [error, setError] = useState("");

  async function choose(role: "tenant" | "dealer") {
    setBusyRole(role);
    setError("");
    try {
      const { error: chooseError } = await createClient().rpc("set_initial_role", { p_role: role });
      if (chooseError) {
        setError(chooseError.message);
        setBusyRole(null);
        return;
      }
      router.replace(role === "tenant" ? "/" : "/dealer/onboarding");
      router.refresh();
    } catch {
      setError("We could not save your choice. Check your connection and try again.");
      setBusyRole(null);
    }
  }

  return <div className="mt-6 grid gap-3 sm:grid-cols-2">
    <button className="group flex min-h-56 w-full flex-col rounded-2xl border border-line bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 disabled:cursor-wait disabled:opacity-70" disabled={busyRole !== null} onClick={() => choose("tenant")} type="button">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-light text-brand-dark"><House aria-hidden="true" size={23} /></span>
      <span className="mt-5 flex w-full items-center justify-between gap-2"><span className="text-lg font-bold">{busyRole === "tenant" ? "Setting up…" : "Find a rental"}</span><ArrowRight aria-hidden="true" className="shrink-0 text-brand transition group-hover:translate-x-1" size={18} /></span>
      <span className="mt-2 block text-sm leading-6 text-muted">Browse local homes, save your favorites, and request a viewing.</span>
    </button>
    <button className="group flex min-h-56 w-full flex-col rounded-2xl border border-line bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 disabled:cursor-wait disabled:opacity-70" disabled={busyRole !== null} onClick={() => choose("dealer")} type="button">
      <span className="grid size-12 place-items-center rounded-2xl bg-[#F9ECE4] text-[#9C5433]"><Building2 aria-hidden="true" size={23} /></span>
      <span className="mt-5 flex w-full items-center justify-between gap-2"><span className="text-lg font-bold">{busyRole === "dealer" ? "Setting up…" : "List a home"}</span><ArrowRight aria-hidden="true" className="shrink-0 text-brand transition group-hover:translate-x-1" size={18} /></span>
      <span className="mt-2 block text-sm leading-6 text-muted">Create an owner or dealer profile and add rental properties.</span>
    </button>
    {error ? <p className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
  </div>;
}
