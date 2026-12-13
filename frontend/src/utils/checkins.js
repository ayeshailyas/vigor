import { isoDate, parseDate } from "./format";

const WEEKS_SHOWN = 53;

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// The Sunday that starts a date's week.
function weekStart(date) {
  return addDays(date, -date.getDay());
}

// Map of local day (YYYY-MM-DD) to the gym names checked in to that day.
export function groupByDay(checkins) {
  const days = new Map();
  for (const checkin of checkins) {
    const day = isoDate(parseDate(checkin.checked_in_at));
    days.set(day, [...(days.get(day) ?? []), checkin.gym_name]);
  }
  return days;
}

// The last year as weeks of days, oldest first. Days after today are left out.
export function calendarWeeks(today = new Date()) {
  const first = addDays(weekStart(today), -7 * (WEEKS_SHOWN - 1));
  return Array.from({ length: WEEKS_SHOWN }, (_, week) => (
    Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day)).filter((date) => date <= today)
  ));
}

// Weeks in a row with a check-in. This week only counts once it has one, so an
// empty week so far doesn't end the streak.
export function weeklyStreak(checkins, today = new Date()) {
  const weeks = new Set(checkins.map((checkin) => isoDate(weekStart(parseDate(checkin.checked_in_at)))));
  let week = weekStart(today);
  if (!weeks.has(isoDate(week))) week = addDays(week, -7);
  let streak = 0;
  while (weeks.has(isoDate(week))) {
    streak += 1;
    week = addDays(week, -7);
  }
  return streak;
}

export function countThisMonth(checkins, today = new Date()) {
  const month = isoDate(today).slice(0, 7);
  return checkins.filter((checkin) => isoDate(parseDate(checkin.checked_in_at)).startsWith(month)).length;
}

// Gyms by number of visits, most first.
export function visitsByGym(checkins) {
  const gyms = new Map();
  for (const { gym_id, gym_name } of checkins) {
    gyms.set(gym_id, { gym_id, gym_name, visits: (gyms.get(gym_id)?.visits ?? 0) + 1 });
  }
  return [...gyms.values()].sort((a, b) => b.visits - a.visits || a.gym_name.localeCompare(b.gym_name));
}
