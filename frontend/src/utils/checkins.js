import { isoDate, parseDate } from "./format";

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

// The year up to today, oldest first, split into weeks that start on Sunday.
// The first and last weeks only have the days inside that year.
export function calendarWeeks(today = new Date()) {
  const weeks = [];
  let date = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate() + 1);
  while (date <= today) {
    if (!weeks.length || date.getDay() === 0) weeks.push([]);
    weeks.at(-1).push(date);
    date = addDays(date, 1);
  }
  return weeks;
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
