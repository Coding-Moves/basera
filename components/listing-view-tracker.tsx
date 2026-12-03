"use client";

import { useEffect } from "react";

export function ListingViewTracker({ listingId }: { listingId: string }) {
  useEffect(() => {
    void fetch(`/api/listings/${listingId}/view`, { method: "POST", credentials: "same-origin", cache: "no-store", keepalive: true });
  }, [listingId]);

  return null;
}
