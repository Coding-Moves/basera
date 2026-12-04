const friendlyErrors: Record<string, string> = {
  "42501": "You do not have permission to do that.",
  "23514": "Some of the information needs to be corrected.",
  "23505": "That record already exists.",
  P0002: "We could not find that item.",
  "22023": "Please check the information and try again.",
};

// Accept the legacy fallback argument for compatibility, but ignore it so raw
// backend messages never reach the UI.
export function databaseErrorMessage(code?: string | null, _fallback?: string | null): string {
  void _fallback;
  if (code && friendlyErrors[code]) return friendlyErrors[code];
  return "Something went wrong. Please try again.";
}

export function requestErrorMessage(): string {
  return "We couldn’t complete that request. Check your connection and try again.";
}

export function publishListingErrorMessage(code?: string | null, detail?: string | null): string {
  if (code === "23514") {
    const reason = detail?.toLowerCase() ?? "";
    if (reason.includes("photo")) return "Add between 4 and 12 photos before publishing this home.";
    if (reason.includes("listing slots")) return "Your plan has no listing slots left. Mark a rented home as rented to free a slot.";
    return "This home needs 4–12 photos and an available listing slot before it can be published.";
  }
  return databaseErrorMessage(code);
}
