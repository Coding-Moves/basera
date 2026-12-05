export const pricingPlans = [
  {
    code: "starter",
    name: "Starter",
    audience: "For owners getting started",
    description: "Try listing your rental homes with no subscription.",
    monthlyPrice: 0,
    listingsLimit: 10,
    boostsLimit: 0,
    seats: 1,
  },
  {
    code: "standard",
    name: "Standard",
    audience: "For growing home lists",
    description: "Room for more homes and a monthly listing boost.",
    monthlyPrice: 2500,
    listingsLimit: 20,
    boostsLimit: 1,
    seats: 1,
  },
  {
    code: "pro",
    name: "Pro",
    audience: "For active property dealers",
    description: "More space for a busy rental business.",
    monthlyPrice: 6000,
    listingsLimit: 50,
    boostsLimit: 5,
    seats: 1,
  },
  {
    code: "agency",
    name: "Agency partnership",
    audience: "For agencies and partners",
    description: "A larger package for teams managing homes together.",
    monthlyPrice: 15000,
    listingsLimit: null,
    boostsLimit: 15,
    seats: 5,
  },
] as const;

export type PaidPlanCode = Exclude<(typeof pricingPlans)[number]["code"], "starter">;

export function formatMonthlyPrice(amount: number) {
  return `Rs ${amount.toLocaleString("en-PK")}`;
}

export function getPaidPlan(code: string | undefined) {
  return pricingPlans.find((plan) => plan.code === code && plan.monthlyPrice > 0);
}
