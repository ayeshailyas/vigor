import { Check } from "lucide-react";
import Card from "../Card";
import StatCard from "../dashboard/StatCard";
import { daysSince } from "../../utils/format";
import { requestInsights } from "../../utils/requestInsights";

const days = (count) => (count === 1 ? "1 day" : `${count} days`);

const requestCount = (count) => `${count} ${count === 1 ? "request" : "requests"}`;

// Each looks different without its color too: a check, a solid box, and an empty one.
const stages = [
  { status: "Resolved", label: "Fixed", box: "border-green-600 bg-green-600" },
  { status: "In Progress", label: "In progress", box: "border-blue-600 bg-blue-600" },
  { status: "Pending", label: "Pending", box: "border-amber-600 bg-surface" },
];

function Box({ stage }) {
  return (
    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded border-2 ${stage.box}`}>
      {stage.status === "Resolved" && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
    </span>
  );
}

function summarize(months, olderOpen) {
  const total = months.reduce((sum, month) => sum + month.total, 0);
  const fixed = months.reduce((sum, month) => sum + month.counts.Resolved, 0);
  const older = olderOpen > 0 ? ` ${olderOpen} older ${olderOpen === 1 ? "request is" : "requests are"} still open.` : "";
  if (total === 0) return `Nothing has been reported in the last 12 months.${older}`;
  const open = total - fixed;
  return `${fixed} of ${requestCount(total)} reported in the last 12 months ${fixed === 1 ? "is" : "are"} fixed. ${open === 0 ? "None are" : open === 1 ? "1 is" : `${open} are`} still open.${older}`;
}

// One box per request, in the month it was reported, so a month fills in as its requests get fixed.
function ProgressChart({ months, olderOpen }) {
  // The empty months before the first request share one row.
  const first = months.findIndex((month) => month.total > 0);
  const shown = first === -1 ? [] : months.slice(first);

  return (
    <Card className="min-w-0">
      <h2 className="text-xl font-bold text-primary">Progress on requests</h2>
      <p className="mt-1 font-medium">{summarize(months, olderOpen)}</p>
      {shown.length > 0 && (
        <>
          <p className="mt-2 max-w-3xl text-sm text-muted">
            Each box is one request, in the month it was reported, showing where it stands today. Recent months have had less time, so look for boxes that aren't fixed in the older ones.
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted" aria-hidden="true">
            {stages.map((stage) => (
              <li key={stage.status} className="flex items-center gap-2"><Box stage={stage} /> {stage.label}</li>
            ))}
          </ul>
          <ol className="mt-4 divide-y divide-border border-t border-border text-sm">
            {first > 0 && <li className="py-3 text-muted">None reported {first === 1 ? `in ${months[0].name}` : `from ${months[0].name} to ${months[first - 1].name}`}</li>}
            {shown.map((month) => (
              <li key={month.name} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[8.5rem_1fr_auto]">
                <span className="font-medium">{month.name}</span>
                <span className="text-muted sm:order-last">
                  {month.total === 0 ? "None reported" : `${month.counts.Resolved} of ${month.total} fixed`}
                  {month.total > 0 && <span className="sr-only">, {month.counts["In Progress"]} in progress, {month.counts.Pending} pending</span>}
                </span>
                {month.total > 0 && (
                  <span className="col-span-2 flex flex-wrap gap-1.5 sm:col-span-1" aria-hidden="true">
                    {stages.flatMap((stage) => Array.from({ length: month.counts[stage.status] }, (_, index) => (
                      <Box key={`${stage.status}-${index}`} stage={stage} />
                    )))}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </Card>
  );
}

// Gray, because green means fixed in the chart above.
function BarList({ title, text, items }) {
  return (
    <Card className="min-w-0">
      <h2 className="text-xl font-bold text-primary">{title}</h2>
      <p className="mt-1 text-sm text-muted">{text}</p>
      {items.length === 0 && <p className="mt-4 text-muted">Nothing reported.</p>}
      <ol className="mt-4 grid gap-3 text-sm">
        {items.map(({ name, count }) => (
          <li key={name}>
            <div className="flex justify-between gap-3">
              <span className="min-w-0 wrap-anywhere">{name}</span>
              <span className="font-semibold">{count}</span>
            </div>
            <div className="mt-1 h-2 rounded bg-background" aria-hidden="true">
              <div className="h-2 rounded bg-gray-400" style={{ width: `${(count / items[0].count) * 100}%` }} />
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

// How quickly requests get fixed, and where they keep coming from.
// `oneGym` is true when the requests are all from one gym, so it needn't be named.
export default function RequestInsights({ requests, oneGym }) {
  const insights = requestInsights(requests);
  const { averageDays, fixedThisYear, longestOpen, reportedLately, reportedBefore } = insights;

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted">Worked out from the requests members report. Rejected and cancelled requests are only counted at the bottom.</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Average time to fix"
          value={averageDays === null ? "—" : averageDays === 0 ? "Same day" : days(averageDays)}
          note={averageDays === null ? "Nothing has been fixed in the last 12 months." : `From reported to resolved, for the ${requestCount(fixedThisYear)} fixed in the last 12 months.`}
        />
        <StatCard
          label="Longest open" value={longestOpen ? days(daysSince(longestOpen.submitted_at)) : "None"}
          note={longestOpen ? `How long your oldest unfixed request has been waiting.${oneGym ? "" : ` It's at ${longestOpen.gym_name}.`}` : "You have no open requests."}
          to={longestOpen && `/staff/maintenance#request-${longestOpen.request_id}`}
        />
        <StatCard label="Reported in the last 30 days" value={reportedLately} note={`New requests from members. There ${reportedBefore === 1 ? "was" : "were"} ${reportedBefore} in the 30 days before that.`} />
      </div>
      <ProgressChart months={insights.months} olderOpen={insights.olderOpen} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {oneGym ? (
          <Card className="min-w-0">
            <h2 className="text-xl font-bold text-primary">Total requests</h2>
            <p className="mt-1 text-sm text-muted">Reported at this gym in the last 12 months, including ones already fixed.</p>
            <p className="mt-4 text-3xl font-bold text-primary">{insights.reportedThisYear}</p>
          </Card>
        ) : (
          <BarList title="Most requests by gym" text="Where problems were reported most in the last 12 months, including ones already fixed." items={insights.byGym} />
        )}
        <BarList title="Most requests by equipment" text="What was reported most in the last 12 months. Requests that don't name any equipment aren't counted." items={insights.byEquipment} />
      </div>
      <section aria-labelledby="closed-unfixed">
        <h2 id="closed-unfixed" className="mt-2 text-xl font-bold text-primary">Closed without a fix</h2>
        <p className="mt-1 text-sm text-muted">Requests reported in the last 12 months that won't be worked on.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <StatCard label="Rejected" value={insights.rejected} note="Your staff decided these won't be done." />
          <StatCard label="Cancelled" value={insights.cancelled} note="The member who reported these took them back." />
        </div>
      </section>
    </div>
  );
}
