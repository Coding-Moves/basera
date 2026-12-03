"use client";

import { useEffect, useRef } from "react";

export function ListingViewTracker({ listingId }: { listingId: string }) {
  const lastTrackedListingId = useRef<string | null>(null);

  useEffect(() => {
    if (lastTrackedListingId.current === listingId) return;
    lastTrackedListingId.current = listingId;
    void fetch(`/api/listings/${listingId}/view`, { method: "POST", credentials: "same-origin", cache: "no-store" }).catch(() => undefined);
  }, [listingId]);

  return null;
}
