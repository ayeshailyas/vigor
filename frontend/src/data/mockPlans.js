export const mockPlans = [
  {
    plan_id: 1,
    name: "Starter",
    can_review: false,
    icon: "leaf",
    monthly_price: 0,
    // Colors step from the light brand green to the dark one as tiers go up.
    gradient: "from-secondary to-success",
    accent: "text-success",
    button: "bg-gradient-to-r from-secondary to-success",
    features: [
      { highlight: "Browse", text: "all outdoor gyms" },
      { highlight: "Read", text: "community reviews" },
      { highlight: "Report", text: "broken equipment" },
    ],
  },
  {
    plan_id: 2,
    name: "Plus",
    can_review: true,
    icon: "dumbbell",
    monthly_price: 15,
    popular: true,
    gradient: "from-success to-primary-hover",
    accent: "text-primary-hover",
    button: "bg-gradient-to-r from-success to-primary-hover",
    features: [
      { highlight: "Everything", text: "in Starter" },
      { highlight: "Unlimited", text: "saved favorite gyms" },
      { highlight: "Write", text: "reviews and ratings" },
      { highlight: "Live", text: "equipment status alerts" },
    ],
  },
  {
    plan_id: 3,
    name: "Pro",
    can_review: true,
    icon: "trophy",
    monthly_price: 30,
    gradient: "from-primary to-[#0B2E19]",
    accent: "text-primary",
    button: "bg-gradient-to-r from-primary to-[#0B2E19]",
    features: [
      { highlight: "Everything", text: "in Plus" },
      { highlight: "Priority", text: "maintenance requests" },
      { highlight: "Personalized", text: "workout plans" },
      { highlight: "Early access", text: "to new features" },
    ],
  },
];

// Yearly billing is 15% off twelve months at the monthly price.
export const YEARLY_DISCOUNT = 0.15;

// Price before any discount: one month, or twelve months for yearly billing.
export function fullPrice(plan, billing) {
  return billing === "yearly" ? plan.monthly_price * 12 : plan.monthly_price;
}

export function planPrice(plan, billing) {
  const price = fullPrice(plan, billing);
  return billing === "yearly"
    ? Math.round(price * (1 - YEARLY_DISCOUNT) * 100) / 100
    : price;
}

export function getPlan(planId) {
  return mockPlans.find((plan) => plan.plan_id === planId) ?? mockPlans[0];
}

export function canWriteReviews(planId) {
  return getPlan(planId).can_review;
}

// Cheapest plan that unlocks reviews, used for upgrade prompts.
export const reviewPlan = mockPlans.find((plan) => plan.can_review);
