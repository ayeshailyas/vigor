import { formatDate, isoDate } from "./format";

// A city pays for a month at a time, and end_date is the last day it has paid for.
// Every subscription that renews has one unpaid invoice, for the month after that.

const DUE_SOON_DAYS = 7;

export const isUnpaid = (payment) => payment.payment_status === "Pending";

export function nextInvoice(subscription, payments) {
  return payments.find((payment) => isUnpaid(payment) && payment.subscription_id === subscription?.subscription_id);
}

// The only payment that can be undone, unless the subscription was cancelled.
export function latestPaid(subscription, payments) {
  return payments
    .filter((payment) => payment.subscription_id === subscription.subscription_id && payment.payment_status === "Successful")
    .sort((a, b) => b.billing_period_end.localeCompare(a.billing_period_end) || b.payment_id - a.payment_id)[0];
}

export function paymentStatus(payment) {
  return { Pending: "Unpaid", Successful: "Paid" }[payment.payment_status] ?? payment.payment_status;
}

// Paid time runs out within a week, and nobody has cancelled.
export function isDueSoon(subscription) {
  if (subscription?.subscription_status !== "Active" || !subscription.end_date) return false;
  const limit = new Date();
  limit.setDate(limit.getDate() + DUE_SOON_DAYS);
  return subscription.end_date <= isoDate(limit);
}

// The subscription that matters today: the open one, else one that a payment would open.
export function currentSubscription(subscriptions) {
  return subscriptions.find((item) => item.is_open)
    ?? subscriptions.find((item) => item.subscription_status === "Pending")
    ?? subscriptions.find((item) => item.subscription_status === "Expired")
    ?? null;
}

// The subscription to show for a city: its current one, else the one that ended last.
export function shownSubscription({ current, subscriptions }) {
  return current ?? subscriptions.filter((item) => item.end_date)
    .sort((a, b) => b.end_date.localeCompare(a.end_date))[0] ?? null;
}

// Whether a city has nothing to renew, so an admin can start a new subscription.
// Expired ones from before prepaid billing have no invoice.
export function canStart({ current }, payments) {
  return !current || (current.subscription_status === "Expired" && !nextInvoice(current, payments));
}

// "Paid until Dec 17, 2026"
export function paidUntil({ subscription_status: status, end_date: date }) {
  if (!date) return status === "Pending" ? "Waiting for the first payment" : "—";
  if (status === "Cancelled") return `${date < isoDate() ? "Ended" : "Ends"} ${formatDate(date)}`;
  return `${status === "Expired" ? "Expired" : "Paid until"} ${formatDate(date)}`;
}
