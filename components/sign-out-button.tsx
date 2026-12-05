"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton({ className, role }: { className?: string; role?: "menuitem" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    const { error } = await createClient().auth.signOut();
    setBusy(false);
    if (!error) router.replace("/");
  }

  return <button className={className ?? "min-h-11 rounded-full border border-line px-4 py-2 text-muted hover:bg-white disabled:opacity-60"} disabled={busy} onClick={signOut} role={role} type="button">{busy ? "Signing out…" : "Sign out"}</button>;
}
