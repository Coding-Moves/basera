"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function SaveListingButton({ listingId, initialSaved = false, nextPath, placement = "overlay" }: { listingId: string; initialSaved?: boolean; nextPath: string; placement?: "overlay" | "inline" }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function toggleSaved() {
    if (busy) return;
    const previous = saved;
    const next = !previous;
    setSaved(next);
    setBusy(true);
    setMessage("");

    try {
      const supabase = createClient();
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) {
        setSaved(previous);
        router.push(`/login?next=${encodeURIComponent(nextPath)}`);
        return;
      }

      const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
      if (profileError || profile?.role !== "tenant") {
        setSaved(previous);
        setMessage("Sign in with a renter account to save homes.");
        return;
      }

      const { error } = next
        ? await supabase.from("saved_listings").insert({ listing_id: listingId, tenant_id: auth.user.id })
        : await supabase.from("saved_listings").delete().eq("listing_id", listingId).eq("tenant_id", auth.user.id);

      if (error && !(next && error.code === "23505")) {
        setSaved(previous);
        setMessage("We could not update your saved homes. Please try again.");
        return;
      }

      setSaved(next);
      router.refresh();
    } catch {
      setSaved(previous);
      setMessage("We could not update your saved homes. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className={placement === "overlay" ? "absolute right-3 top-3 z-10" : "relative inline-flex"}>
    <button aria-label={saved ? "Remove from saved homes" : "Save home"} aria-pressed={saved} className="grid size-11 place-items-center rounded-full border border-white/80 bg-white/95 text-brand-dark shadow-md transition hover:scale-105 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-70" disabled={busy} onClick={toggleSaved} type="button">
      <Heart aria-hidden="true" className={saved ? "fill-rose-600 text-rose-600" : ""} size={20} />
    </button>
    {message ? <span aria-live="polite" className="absolute right-0 top-12 w-56 rounded-lg bg-white p-2 text-xs font-medium text-muted shadow-lg" role="status">{message}</span> : null}
  </div>;
}
