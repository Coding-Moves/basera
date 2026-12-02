"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function DealerReviewButtons({ dealerId }: { dealerId: string }) {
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
  return <div className="flex flex-wrap gap-2"><button className="rounded-lg bg-brand px-3 py-2 text-xs font-bold text-white disabled:opacity-60" disabled={busy} onClick={() => review(true)} type="button">Approve owner</button><button className="rounded-lg border border-line px-3 py-2 text-xs font-bold disabled:opacity-60" disabled={busy} onClick={() => review(false)} type="button">Suspend</button>{error ? <p className="w-full text-xs text-danger">{error}</p> : null}</div>;
}
