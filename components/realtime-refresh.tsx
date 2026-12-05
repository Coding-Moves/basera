"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

type RealtimeTable = "listings" | "visits" | "enquiries" | "visit_slots";

const RealtimeSubscription = dynamic(() => import("@/components/realtime-refresh-subscription"), {
  ssr: false,
  loading: () => <RealtimeStatus label="Connecting to live updates" />,
});

export function RealtimeRefresh({ tables, label = "Live updates" }: { tables: RealtimeTable[]; label?: string }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setReady(true), 2500);
    return () => window.clearTimeout(timeout);
  }, []);

  return ready ? <RealtimeSubscription label={label} tables={tables} /> : <RealtimeStatus label="Connecting to live updates" />;
}

function RealtimeStatus({ label }: { label: string }) {
  return <span aria-live="polite" className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1.5 text-xs text-muted"><span aria-hidden="true" className="size-2 rounded-full bg-amber-400" />{label}</span>;
}
