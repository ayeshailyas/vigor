import { useEffect, useMemo, useRef, useState } from "react";
import { calendarWeeks, groupByDay } from "../utils/checkins";
import { formatDate, isoDate } from "../utils/format";

// Index is the number of check-ins that day, up to 3 or more.
const shades = ["bg-border/60", "bg-secondary", "bg-[#15803D]", "bg-[#0B2E19]"];
const shade = (count) => shades[Math.min(count, shades.length - 1)];
// Bigger squares on phones, where the calendar scrolls sideways.
const square = "block h-5 w-5 rounded-sm sm:h-3 sm:w-3";

function monthLabel(week, previous) {
  const month = week[0].getMonth();
  return previous && previous[0].getMonth() !== month
    ? week[0].toLocaleDateString(undefined, { month: "short" })
    : "";
}

// A year of check-ins, one square per day and one column per week.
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
  const detail = shown && `${formatDate(shown)}: ${days.get(shown).join(", ")}`;

  return (
    <div>
      <div ref={scroller} className="overflow-x-auto pb-2">
        <div className="flex w-max gap-1 sm:gap-[3px]">
          {weeks.map((week, index) => (
            <div key={isoDate(week[0])} className="grid w-5 content-start gap-1 sm:w-3 sm:gap-[3px]">
              <span className="h-5 whitespace-nowrap text-xs text-muted" aria-hidden="true">
                {monthLabel(week, weeks[index - 1])}
              </span>
              {week.map((date) => {
                const day = isoDate(date);
                const gyms = days.get(day);
                return gyms ? (
                  <button
                    key={day}
                    type="button"
                    aria-label={`${formatDate(day)}: ${gyms.join(", ")}`}
                    aria-pressed={selected === day}
                    onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(day); }}
                    onPointerLeave={() => setHovered(null)}
                    onClick={() => toggle(day)}
                    className={`${square} ${shade(gyms.length)} outline-offset-1 focus-visible:outline-2 ${selected === day ? "outline-2 outline-text" : ""}`}
                  />
                ) : (
                  <span key={day} className={`${square} ${shade(0)}`} />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm text-muted">
        <p className="min-w-0 wrap-anywhere">{detail ?? "Select a green square to see where you went."}</p>
        <div className="flex items-center gap-3 text-xs">
          <span>Check-ins a day:</span>
          {["0", "1", "2", "3+"].map((label, count) => (
            <span key={label} className="flex items-center gap-1">
              <span className={`h-3 w-3 rounded-sm ${shade(count)}`} aria-hidden="true" /> {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
