import { formatDate, parseDate } from "./format";

// What's left before a municipality is up and running. Nothing extra is stored:
// each step is worked out from its subscription, payments, accounts, and gyms.
// `action` names the dialog that completes the step, when it can be done now.
export function onboardingSteps(entity, payments) {
  const { current, gyms, staff } = entity;
  const isActive = current?.subscription_status === "Active";
  const charges = payments.filter((payment) => current && payment.subscription_id === current.subscription_id);
  const unpaid = charges.find((payment) => payment.payment_status === "Pending")
    ?? charges.find((payment) => payment.payment_status === "Failed");
  const managers = staff.filter((account) => account.is_active && account.is_manager);
  const signedIn = managers.some((account) => !account.must_change_password);
  const waiting = managers[0];
  const expired = waiting?.temp_password_expires_at && parseDate(waiting.temp_password_expires_at) < new Date();

  return [
    {
      label: "Choose a plan",
      done: Boolean(current),
      note: current && `${current.plan_name} plan`,
      action: "subscribe",
      actionLabel: "Add subscription",
    },
    {
      label: "Bill the first period",
      done: isActive || Boolean(unpaid),
      action: current && "charge",
      actionLabel: "Add charge",
    },
    {
      label: "Receive payment",
      done: isActive,
      note: !isActive && "This activates the subscription.",
      action: unpaid && "pay",
      actionLabel: "Mark paid",
      payment: unpaid,
    },
    {
      label: "Create the first manager",
      done: managers.length > 0,
      note: managers.length > 0 ? `${waiting.first_name} ${waiting.last_name}` : "They add the rest of their team themselves.",
      action: "manager",
      actionLabel: "Add manager",
    },
    {
      label: "Manager logs in",
      done: signedIn,
      note: !signedIn && waiting && (expired
        ? "Their temporary password has expired."
        : `Their temporary password works until ${formatDate(waiting.temp_password_expires_at)}.`),
      action: waiting && "reset",
      actionLabel: "Reset password",
      // Up to them, unless their password has run out.
      waiting: Boolean(waiting) && !expired,
      account: waiting,
    },
    {
      label: "Add the first gym",
      done: gyms.length > 0,
      note: gyms.length === 0 && "The city's employees do this from their dashboard.",
      // No action: cities manage their own gyms.
      waiting: true,
    },
  ];
}

// The first step someone on the team can do now. When everything left is up to
// the city, it's the step being waited on.
export function nextStep(steps) {
  const left = steps.filter((step) => !step.done);
  return left.find((step) => step.action && !step.waiting) ?? left[0];
}

// Municipalities that are new or starting again. Ones that were set up before
// and then cancelled or suspended are a billing matter instead.
export function isOnboarding(entity, payments) {
  const lapsed = !entity.current && entity.subscriptions.length > 0;
  if (lapsed || entity.current?.subscription_status === "Suspended") return false;
  return onboardingSteps(entity, payments).some((step) => !step.done);
}
