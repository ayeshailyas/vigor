import { formatMonth, isoDate, parseDate } from "./format";

// The month the fiscal year starts in, 1 to 12. Change it here if Vigor's
// fiscal year isn't the calendar year.
const FISCAL_YEAR_START_MONTH = 1;

// Fiscal years are named for the calendar year they end in.
export function fiscalPeriod(date) {
  const start = FISCAL_YEAR_START_MONTH - 1;
  const monthsIn = (date.getMonth() - start + 12) % 12;
  const endsNextYear = start > 0 && date.getMonth() >= start;
  return { year: date.getFullYear() + (endsNextYear ? 1 : 0), quarter: Math.floor(monthsIn / 3) + 1 };
}

// "Jan – Mar"
export function quarterMonths(quarter) {
  const first = FISCAL_YEAR_START_MONTH - 1 + (quarter - 1) * 3;
  const name = (month) => new Date(2000, month, 1).toLocaleDateString(undefined, { month: "short" });
  return `${name(first)} – ${name(first + 2)}`;
}

function collected(payments) {
  return payments.filter((payment) => payment.payment_status === "Successful" && payment.payment_date);
}

// Every fiscal year with money collected, plus the current one, newest first.
export function fiscalYears(payments) {
  const years = collected(payments).map((payment) => fiscalPeriod(parseDate(payment.payment_date)).year);
  return [...new Set([fiscalPeriod(new Date()).year, ...years])].sort((a, b) => b - a);
}

// Money collected in a fiscal year, by the date each payment arrived.
export function revenueByQuarter(payments, year) {
  const quarters = [1, 2, 3, 4].map((quarter) => ({ quarter, count: 0, total: 0 }));
  for (const payment of collected(payments)) {
    const period = fiscalPeriod(parseDate(payment.payment_date));
    if (period.year !== year) continue;
    quarters[period.quarter - 1].count += 1;
    quarters[period.quarter - 1].total += Number(payment.amount);
  }
  return quarters;
}

export const REPORT_PERIODS = ["This month", "Last month", "This quarter", "This fiscal year", "Last fiscal year"];

// The first and last day of a report period, as YYYY-MM-DD.
export function periodRange(period, today = new Date()) {
  const month = today.getMonth();
  const monthsIn = (month - (FISCAL_YEAR_START_MONTH - 1) + 12) % 12;
  // [first month relative to this one, number of months]
  const [offset, length] = {
    "This month": [0, 1],
    "Last month": [-1, 1],
    "This quarter": [-(monthsIn % 3), 3],
    "This fiscal year": [-monthsIn, 12],
    "Last fiscal year": [-monthsIn - 12, 12],
  }[period];
  const year = today.getFullYear();
  return {
    from: isoDate(new Date(year, month + offset, 1)),
    to: isoDate(new Date(year, month + offset + length, 0)),
  };
}

function totalsBy(payments, getId, getName) {
  const groups = new Map();
  for (const payment of payments) {
    const id = getId(payment);
    const group = groups.get(id) ?? { id, name: getName(payment), count: 0, total: 0 };
    group.count += 1;
    group.total += Number(payment.amount);
    groups.set(id, group);
  }
  return [...groups.values()];
}

// Money collected from one day to another, both included.
export function revenueReport(payments, from, to) {
  const paidOn = (payment) => isoDate(parseDate(payment.payment_date));
  const included = collected(payments)
    .filter((payment) => paidOn(payment) >= from && paidOn(payment) <= to)
    .sort((a, b) => paidOn(a).localeCompare(paidOn(b)));
  return {
    payments: included,
    cities: totalsBy(included, (payment) => payment.entity_name, (payment) => payment.entity_name)
      .sort((a, b) => b.total - a.total),
    months: totalsBy(included, (payment) => paidOn(payment).slice(0, 7), (payment) => formatMonth(payment.payment_date)),
    count: included.length,
    total: included.reduce((sum, payment) => sum + Number(payment.amount), 0),
  };
}
