"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function DealerReviewButtons({ dealerId, verificationReady }: { dealerId: string; verificationReady: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function review(approve: boolean) {
    setBusy(true); setError("");
    const { error: rpcError } = await createClient().rpc("review_dealer", { p_dealer_id: dealerId, p_approve: approve });
    setBusy(false);
    if (rpcError) return setError(rpcError.message);
    router.refresh();
  }
  return <div className="flex flex-wrap gap-2"><button className="rounded-lg bg-brand px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={busy || !verificationReady} onClick={() => review(true)} type="button">Approve profile</button><button className="rounded-lg border border-line px-3 py-2 text-xs font-bold disabled:opacity-60" disabled={busy} onClick={() => review(false)} type="button">Suspend</button>{!verificationReady ? <p className="w-full text-xs text-muted">A readable CNIC photo is required before approval.</p> : null}{error ? <p className="w-full text-xs text-danger">{error}</p> : null}</div>;
}
