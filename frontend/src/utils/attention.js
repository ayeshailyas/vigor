import { isDueSoon, nextInvoice } from "./billing";
import { formatDate, formatMoney } from "./format";

const ONBOARDING = "/admin/onboarding";
const BILLING = "/admin/billing";

// What an admin has to act on, most urgent first. `page` is where that's done. Items about a
// city have its `entity`, and an `invoice` when recording its payment would settle them.
export function attentionItems({ entities, payments, planRequests }) {
  const about = (status, page, describe) => (entity) => ({
    id: `entity-${entity.entity_id}`, status, page, entity, name: entity.entity_name,
    text: describe(entity.current), invoice: nextInvoice(entity.current, payments),
  });
  const withStatus = (status) => entities.filter(({ current }) => current?.subscription_status === status);

  return [
    ...withStatus("Expired").map(about("Expired", BILLING, (current) => `hasn't paid since its month ended on ${formatDate(current.end_date)}`)),
    ...(planRequests ?? []).filter((request) => request.request_status === "Pending").map((request) => ({
      id: `request-${request.plan_request_id}`, status: "New", page: ONBOARDING,
      name: request.city_name, text: `wants to start the ${request.plan_name} plan`,
    })).reverse(), // The API sends the newest first, but the longest wait comes first here.
    ...entities.filter(({ current }) => isDueSoon(current))
      .map(about("Due soon", BILLING, (current) => `has to pay ${formatMoney(current.monthly_price)} by ${formatDate(current.end_date)}`)),
    ...withStatus("Pending").map(about("Pending", ONBOARDING, () => "hasn't made its first payment")),
  ];
}

// How many of them each page has, for the menu.
export function attentionCounts(data) {
  const counts = {};
  for (const { page } of attentionItems(data)) counts[page] = (counts[page] ?? 0) + 1;
  return counts;
}
