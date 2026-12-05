/** Shared homeowner package limits and proposed prices used by landing and help pages. */
export const packagePlans = [
  { code: "starter", name: "Starter", price: "Free", listings: "1 listing", boosts: "No boosts", seats: "1 seat", limit: 1, boostLimit: 0, seatLimit: 1 },
  { code: "standard", name: "Standard", price: "Rs 2,500", listings: "5 listings", boosts: "1 boost", seats: "1 seat", limit: 5, boostLimit: 1, seatLimit: 1 },
  { code: "pro", name: "Pro", price: "Rs 6,000", listings: "20 listings", boosts: "5 boosts", seats: "1 seat", limit: 20, boostLimit: 5, seatLimit: 1 },
  { code: "agency", name: "Agency", price: "Rs 15,000", listings: "Unlimited listings", boosts: "15 boosts", seats: "5 seats", limit: null, boostLimit: 15, seatLimit: 5 },
] as const;
