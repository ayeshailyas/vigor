import { paymentStatus, shownSubscription } from "./billing";

// The sheets in each Excel export, for downloadExcel in excel.js.

const municipality = { header: "Municipality", value: (row) => row.entity_name, width: 32 };

export function subscriptionSheet(rows) {
  return {
    name: "Subscriptions",
    rows,
    columns: [
      { ...municipality, value: ({ entity }) => entity.entity_name },
      { header: "Plan", value: ({ subscription }) => subscription?.plan_name },
      { header: "Monthly price", value: ({ subscription }) => subscription?.monthly_price, type: "money" },
      { header: "Status", value: ({ subscription }) => subscription?.subscription_status ?? "Inactive" },
      { header: "Started", value: ({ subscription }) => subscription?.start_date, type: "date" },
      { header: "Paid until", value: ({ subscription }) => subscription?.end_date, type: "date" },
    ],
  };
}

export function paymentSheet(payments) {
  return {
    name: "Payments",
    rows: payments,
    columns: [
      municipality,
      { header: "Period start", value: (row) => row.billing_period_start, type: "date" },
      { header: "Period end", value: (row) => row.billing_period_end, type: "date" },
      { header: "Amount", value: (row) => row.amount, type: "money" },
      { header: "Currency", value: (row) => row.currency, width: 10 },
      { header: "Status", value: paymentStatus },
      { header: "Paid on", value: (row) => row.payment_date, type: "date" },
      { header: "Reference", value: (row) => row.transaction_reference, width: 28 },
    ],
  };
}

export function municipalitySheets(entities) {
  return [
    {
      name: "Municipalities",
      rows: entities,
      columns: [
        municipality,
        { header: "Contact email", value: (row) => row.contact_email, width: 32 },
        { header: "Contact phone", value: (row) => row.contact_phone },
        { header: "Address", value: (row) => row.address, width: 36 },
        { header: "Plan", value: (row) => shownSubscription(row)?.plan_name },
        { header: "Subscription", value: (row) => shownSubscription(row)?.subscription_status ?? "None" },
        { header: "Paid until", value: (row) => shownSubscription(row)?.end_date, type: "date" },
        { header: "Active gyms", value: (row) => row.gyms.filter((gym) => gym.is_active).length, type: "number" },
        { header: "Staff", value: (row) => row.staff.length, type: "number" },
      ],
    },
    {
      name: "Staff",
      rows: entities.flatMap((entity) => entity.staff.map((person) => ({ ...person, entity_name: entity.entity_name }))),
      columns: [
        municipality,
        { header: "First name", value: (row) => row.first_name },
        { header: "Last name", value: (row) => row.last_name },
        { header: "Email", value: (row) => row.email, width: 32 },
        { header: "Role", value: (row) => (row.is_manager ? "Manager" : "Staff") },
        { header: "Added", value: (row) => row.created_at, type: "date" },
      ],
    },
  ];
}

export function gymSheet(entities) {
  return {
    name: "Gyms",
    rows: entities.flatMap((entity) => entity.gyms.map((gym) => ({ ...gym, entity_name: entity.entity_name }))),
    columns: [
      municipality,
      { header: "Gym", value: (row) => row.gym_name, width: 32 },
      { header: "Address", value: (row) => row.address, width: 44 },
      { header: "Status", value: (row) => (row.is_active ? "Open" : "Closed") },
      { header: "Accessibility", value: (row) => row.accessibility_info, width: 40 },
      { header: "Latitude", value: (row) => row.latitude, type: "number" },
      { header: "Longitude", value: (row) => row.longitude, type: "number" },
    ],
  };
}

export function revenueSheets({ cities, months, payments, count, total }) {
  const amounts = [
    { header: "Payments", value: (row) => row.count, type: "number" },
    { header: "Collected", value: (row) => row.total, type: "money" },
  ];
  return [
    { name: "By municipality", rows: cities, columns: [{ ...municipality, value: (row) => row.name }, ...amounts], totals: ["Total", count, total] },
    { name: "By month", rows: months, columns: [{ header: "Month", value: (row) => row.name, width: 20 }, ...amounts], totals: ["Total", count, total] },
    paymentSheet(payments),
  ];
}
