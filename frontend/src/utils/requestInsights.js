import { isOpen, parseDate } from "./format";

const DAY = 24 * 60 * 60 * 1000;
const MONTHS = 12;

// The names that come up most, as [{ name, count }].
function mostCommon(items, nameOf, limit = 5) {
  const counts = new Map();
  for (const item of items) counts.set(nameOf(item), (counts.get(nameOf(item)) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

// The numbers on the Insights tab. Cancelled and Rejected requests only get their own
// counts, because they'll never be fixed and would look like a backlog. "Year" means
// this month and the 11 before it.
export function requestInsights(all) {
  const now = Date.now();
  const today = new Date();
  const monthStart = (monthsAgo) => new Date(today.getFullYear(), today.getMonth() - monthsAgo, 1);
  const isThisYear = (value) => parseDate(value) >= monthStart(MONTHS - 1);
  const daysOld = (value) => (now - parseDate(value)) / DAY;
  const requests = all.filter((request) => isOpen(request) || request.request_status === "Resolved");
  const fixed = requests.filter((request) => request.resolved_at);
  const thisYear = requests.filter((request) => isThisYear(request.submitted_at));

  const fixTimes = fixed
    .filter((request) => isThisYear(request.resolved_at))
    .map((request) => (parseDate(request.resolved_at) - parseDate(request.submitted_at)) / DAY);
  const closedUnfixed = (status) => all.filter((request) => request.request_status === status && isThisYear(request.submitted_at)).length;
  const reportedBetween = (from, to) => requests.filter(({ submitted_at: date }) => daysOld(date) > from && daysOld(date) <= to).length;

  const months = Array.from({ length: MONTHS }, (_, index) => {
    const start = monthStart(MONTHS - 1 - index);
    const end = monthStart(MONTHS - 2 - index);
    const reported = requests.filter(({ submitted_at: value }) => parseDate(value) >= start && parseDate(value) < end);
    const countOf = (status) => reported.filter((request) => request.request_status === status).length;
    return {
      name: start.toLocaleDateString(undefined, { month: "long", year: "numeric" }),
      total: reported.length,
      counts: { Resolved: countOf("Resolved"), "In Progress": countOf("In Progress"), Pending: countOf("Pending") },
    };
  });

  return {
    averageDays: fixTimes.length > 0 ? Math.round(fixTimes.reduce((sum, days) => sum + days, 0) / fixTimes.length) : null,
    fixedThisYear: fixTimes.length,
    reportedThisYear: thisYear.length,
    reportedLately: reportedBetween(-1, 30),
    reportedBefore: reportedBetween(30, 60),
    longestOpen: requests.filter(isOpen).sort((a, b) => a.submitted_at.localeCompare(b.submitted_at))[0],
    months,
    olderOpen: requests.filter((request) => isOpen(request) && !isThisYear(request.submitted_at)).length,
    rejected: closedUnfixed("Rejected"),
    cancelled: closedUnfixed("Cancelled"),
    byGym: mostCommon(thisYear, (request) => request.gym_name),
    byEquipment: mostCommon(thisYear.filter((request) => request.equipment_name), (request) => request.equipment_name),
  };
}
