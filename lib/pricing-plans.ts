export const pricingPlans = [
  {
    code: "starter",
    name: "Starter",
    monthlyPrice: 0,
    listingsLimit: 10,
    boostsLimit: 0,
    seats: 1,
  },
  {
    code: "standard",
    name: "Standard",
    monthlyPrice: 2500,
    listingsLimit: 20,
    boostsLimit: 1,
    seats: 1,
  },
  {
    code: "pro",
    name: "Pro",
    monthlyPrice: 6000,
    listingsLimit: 50,
    boostsLimit: 5,
    seats: 1,
  },
  {
    code: "agency",
    name: "Agency partnership",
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
