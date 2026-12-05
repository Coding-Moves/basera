"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type RealtimeTable = "listings" | "visits" | "enquiries" | "visit_slots";

export default function RealtimeRefreshSubscription({ tables, label }: { tables: RealtimeTable[]; label: string }) {
  const router = useRouter();
  const [connected, setConnected] = useState(false);
  const tableKey = tables.join(",");

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel(`refresh-${tableKey}-${Math.random().toString(36).slice(2)}`);
    for (const table of tableKey.split(",") as RealtimeTable[]) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, () => router.refresh());
    }
    channel.subscribe((status) => setConnected(status === "SUBSCRIBED"));
    return () => { void supabase.removeChannel(channel); };
  }, [router, tableKey]);

  return <span aria-live="polite" className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1.5 text-xs text-muted"><span aria-hidden="true" className={`size-2 rounded-full ${connected ? "bg-emerald-500" : "bg-amber-400"}`} />{connected ? label : "Connecting to live updates"}</span>;
}
