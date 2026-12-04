"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function EnquiriesNavLink({ dealerIds, initialCount, className, onClick }: { dealerIds: string[]; initialCount: number; className?: string; onClick?: () => void }) {
  const [count, setCount] = useState(initialCount);
  const dealerKey = dealerIds.join(",");

  useEffect(() => {
    if (!dealerKey) return;
    const ids = dealerKey.split(",");
    const supabase = createClient();
    let current = true;
    async function refreshCount() {
      const [enquiries, visits] = await Promise.all([
        supabase.from("enquiries").select("id", { count: "exact", head: true }).in("dealer_id", ids).in("kind", ["call", "whatsapp"]).eq("state", "new"),
        supabase.from("visits").select("id", { count: "exact", head: true }).in("dealer_id", ids).eq("status", "pending"),
      ]);
      if (current && !enquiries.error && !visits.error) setCount((enquiries.count ?? 0) + (visits.count ?? 0));
    }
    const channel = supabase.channel(`enquiries-nav-${dealerKey}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "enquiries" }, () => { void refreshCount(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "visits" }, () => { void refreshCount(); })
      .subscribe((status) => { if (status === "SUBSCRIBED") void refreshCount(); });
    return () => { current = false; void supabase.removeChannel(channel); };
  }, [dealerKey]);

  return <Link aria-label={count ? `Enquiries, ${count} new requests` : "Enquiries"} className={className} href="/dealer/enquiries" onClick={onClick}>{"Enquiries"}{count > 0 ? <span aria-hidden="true" className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-ink">{count > 99 ? "99+" : count}</span> : null}</Link>;
}
