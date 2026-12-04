"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { publishListingErrorMessage, requestErrorMessage } from "@/lib/errors";

export function PublishDraftButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function publish() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { error: publishError } = await createClient().rpc("publish_listing", { p_listing_id: listingId });
      if (publishError) {
        const message = publishError.message.includes("Complete your property profile")
          ? `${publishError.message} Open Profile and complete the required details.`
          : publishListingErrorMessage(publishError.code, publishError.message);
        setError(message);
        return;
      }
      router.refresh();
    } catch {
      setError(requestErrorMessage());
    } finally {
      setBusy(false);
    }
  }

  return <div className="mt-4">
    <button className="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60" disabled={busy} onClick={publish} type="button">
      {busy ? "Publishing…" : "Publish this home"}
    </button>
    {error ? <p className="mt-2 text-sm leading-6 text-danger" role="alert">{error}</p> : null}
  </div>;
}
