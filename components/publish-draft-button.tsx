"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { databaseErrorMessage } from "@/lib/errors";

export function PublishDraftButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function publish() {
    setBusy(true);
    setError("");
    const { error: publishError } = await createClient().rpc("publish_listing", { p_listing_id: listingId });
    setBusy(false);
    if (publishError) {
      const message = publishError.message.includes("Complete your property profile")
        ? `${publishError.message} Open Profile and complete the required details.`
        : publishError.code === "23514"
          ? `${publishError.message} Check the photo requirements and your package’s available listing slots.`
          : databaseErrorMessage(publishError.code, publishError.message);
      setError(message);
      return;
    }
    router.refresh();
  }

  return <div className="mt-4">
    <button className="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60" disabled={busy} onClick={publish} type="button">
      {busy ? "Publishing…" : "Publish this home"}
    </button>
    {error ? <p aria-live="polite" className="mt-2 text-sm leading-6 text-danger">{error}</p> : null}
  </div>;
}
