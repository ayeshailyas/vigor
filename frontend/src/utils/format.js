export function isOpen(request) {
  return request.request_status === "Pending" || request.request_status === "In Progress";
}

export function equipmentName(request) {
  return request.equipment_name ?? "Something else at this gym";
}

// The API sends dates as YYYY-MM-DD and timestamps in UTC without a zone.
export function parseDate(value) {
  if (value.length === 10) return new Date(`${value}T00:00:00`);
  return new Date(/(Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}Z`);
}

export function formatDate(value) {
  if (!value) return "—";
  return parseDate(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

// "April 2026"
export function formatMonth(value) {
  return parseDate(value).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

// "Sat 18, 1:10 PM", for lists that already show the month.
export function formatWeekdayTime(value) {
  const date = parseDate(value);
  const weekday = date.toLocaleDateString(undefined, { weekday: "short" });
  return `${weekday} ${date.getDate()}, ${date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}

export function daysSince(value) {
  return Math.max(0, Math.floor((Date.now() - parseDate(value)) / (1000 * 60 * 60 * 24)));
}

// "today", "1 day ago", "12 days ago"
export function daysAgo(value) {
  const days = daysSince(value);
  if (days === 0) return "today";
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

// Local date as YYYY-MM-DD, for date inputs and comparing with API dates.
export function isoDate(date = new Date()) {
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Prices arrive from the API as decimals or strings.
export function formatMoney(amount, currency = "USD") {
  return Number(amount).toLocaleString("en-US", { style: "currency", currency });
}

export function isOverdue(payment) {
  return payment.payment_status === "Pending"
    && Boolean(payment.billing_period_end)
    && payment.billing_period_end < isoDate();
}

export function billingPeriod(payment) {
  if (!payment.billing_period_start) return "—";
  return `${formatDate(payment.billing_period_start)} – ${formatDate(payment.billing_period_end)}`;
}
