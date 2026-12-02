const friendlyErrors: Record<string, string> = {
  "42501": "You do not have permission to do that.",
  "23514": "Some of the information needs to be corrected.",
  "23505": "That record already exists.",
  P0002: "We could not find that item.",
  "22023": "Please check the information and try again.",
};

export function databaseErrorMessage(code?: string | null, fallback?: string): string {
  if (code && friendlyErrors[code]) return friendlyErrors[code];
  return fallback ?? "Something went wrong. Please try again.";
}
