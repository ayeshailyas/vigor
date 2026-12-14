import { useEffect, useMemo, useRef, useState } from "react";
import { calendarWeeks, groupByDay } from "../utils/checkins";
import { formatDate, isoDate } from "../utils/format";

// Index is the number of check-ins that day, up to 3 or more.
const shades = ["bg-border/60", "bg-secondary", "bg-[#15803D]", "bg-[#0B2E19]"];
const shade = (count) => shades[Math.min(count, shades.length - 1)];

const firstOfMonth = (week) => week?.find((date) => date.getDate() === 1);

// Each month is named above the week its 1st falls in. The first week is named
// too, unless the next label is right beside it.
function monthLabel(weeks, index) {
  const date = firstOfMonth(weeks[index]) ?? (index === 0 && !firstOfMonth(weeks[1]) ? weeks[0][0] : null);
  return date ? date.toLocaleDateString(undefined, { month: "short" }) : "";
}

// "Dec 4, 2026: Harbor Parallel Bars, Riverside Pull-up Park (2 check-ins)"
function describe(day, gyms = []) {
  const names = [...new Set(gyms)].map((name) => {
    const visits = gyms.filter((gym) => gym === name).length;
    return visits > 1 ? `${name} (${visits} check-ins)` : name;
  });
  return `${formatDate(day)}: ${names.join(", ") || "No check-ins"}`;
}

// A year of check-ins, one square per day and one column per week. Squares are
// bigger on phones, where the calendar scrolls sideways.
export default function CheckinCalendar({ checkins }) {
  const days = useMemo(() => groupByDay(checkins), [checkins]);
  const weeks = useMemo(() => calendarWeeks(), []);
  // The day kept open by a click or tap, and the day under the mouse.
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const scroller = useRef(null);

  // Start at today when the year doesn't fit.
  useEffect(() => {
    scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, []);

  // Selecting the same day again clears it.
  function toggle(day) {
    setSelected(selected === day ? null : day);
    setHovered(null);
  }

  const shown = hovered ?? selected;

  return (
    <div>
      <div ref={scroller} className="overflow-x-auto pb-2">
        <div className="flex w-max gap-1 sm:gap-[3px]" onPointerLeave={() => setHovered(null)}>
          {weeks.map((week, index) => (
            <div
              key={isoDate(week[0])}
              className="grid w-5 grid-cols-1 grid-rows-[repeat(8,1.25rem)] gap-1 sm:w-3 sm:grid-rows-[1.25rem_repeat(7,0.75rem)] sm:gap-[3px]"
            >
              <span className="row-start-1 whitespace-nowrap text-xs text-muted" aria-hidden="true">
                {monthLabel(weeks, index)}
              </span>
              {week.map((date) => {
                const day = isoDate(date);
                const gyms = days.get(day);
                return (
                  <button
                    key={day}
                    type="button"
                    // Only days with a check-in are tab stops, so the keyboard doesn't have to pass all 365.
                    tabIndex={gyms ? 0 : -1}
                    aria-label={describe(day, gyms)}
                    aria-pressed={selected === day}
                    onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(day); }}
                    onClick={() => toggle(day)}
                    style={{ gridRowStart: date.getDay() + 2 }}
                    className={`rounded-sm ${shade(gyms?.length ?? 0)} -outline-offset-1 hover:outline-1 focus-visible:outline-2 ${selected === day ? "outline-2 outline-text" : ""}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="mt-2 min-h-5 text-sm text-muted wrap-anywhere">
        {shown ? describe(shown, days.get(shown)) : "Select a day to see where you went."}
      </p>
    </div>
  );
}
