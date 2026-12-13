import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { QrCode } from "lucide-react";
import Card from "../../components/Card";
import CheckinCalendar from "../../components/CheckinCalendar";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import { countThisMonth, visitsByGym, weeklyStreak } from "../../utils/checkins";
import { formatMonth, formatWeekdayTime } from "../../utils/format";

const GYMS_SHOWN = 5;
const HISTORY_STEP = 10;

function MostVisited({ gyms }) {
  return (
    <Card>
      <h2 className="text-xl font-bold text-primary">Most visited gyms</h2>
      <ul className="mt-4 grid gap-4">
        {gyms.slice(0, GYMS_SHOWN).map((gym) => (
          <li key={gym.gym_id}>
            <div className="flex justify-between gap-3 text-sm">
              <Link to={`/gyms/${gym.gym_id}`} className="min-w-0 font-medium wrap-anywhere hover:text-primary hover:underline">{gym.gym_name}</Link>
              <span className="shrink-0 text-muted">{gym.visits} {gym.visits === 1 ? "visit" : "visits"}</span>
            </div>
            <div className="mt-1.5 h-2 rounded-r bg-primary" style={{ width: `${(gym.visits / gyms[0].visits) * 100}%` }} aria-hidden="true" />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function History({ checkins }) {
  const [shown, setShown] = useState(HISTORY_STEP);
  const months = new Map();
  for (const checkin of checkins.slice(0, shown)) {
    const month = formatMonth(checkin.checked_in_at);
    months.set(month, [...(months.get(month) ?? []), checkin]);
  }

  return (
    <Card>
      <h2 className="text-xl font-bold text-primary">History</h2>
      {[...months].map(([month, items]) => (
        <section key={month} className="mt-4">
          <h3 className="text-sm font-semibold text-muted">{month}</h3>
          <ul className="mt-1 divide-y divide-border">
            {items.map((checkin) => (
              <li key={checkin.checkin_id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2 text-sm">
                <Link to={`/gyms/${checkin.gym_id}`} className="min-w-0 font-medium wrap-anywhere hover:text-primary hover:underline">{checkin.gym_name}</Link>
                <time dateTime={checkin.checked_in_at} className="text-muted">{formatWeekdayTime(checkin.checked_in_at)}</time>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {checkins.length > shown && (
        <div className="mt-4">
          <RowAction onClick={() => setShown(shown + HISTORY_STEP)}>Show older check-ins</RowAction>
        </div>
      )}
    </Card>
  );
}

export default function Activity() {
  const { checkins } = useOutletContext().data;
  const gyms = visitsByGym(checkins);
  const stats = [
    { label: "This month", value: countThisMonth(checkins) },
    { label: "Weeks in a row", value: weeklyStreak(checkins) },
    { label: "Gyms visited", value: gyms.length },
    { label: "All check-ins", value: checkins.length },
  ];

  if (checkins.length === 0) {
    return (
      <>
        <PageHeader title="Activity" />
        <Card className="grid justify-items-center gap-3 text-center">
          <QrCode className="h-10 w-10 text-primary" aria-hidden="true" />
          <h2 className="text-xl font-bold text-primary">No check-ins yet</h2>
          <p className="max-w-md text-muted">
            Scan the Vigor QR code at a gym with your phone's camera to check in. Your visits will show up here.
          </p>
          <Link to="/gyms" className="font-semibold text-primary underline">Find a gym</Link>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Activity" description="Scan the QR code at a gym to check in." />
      <div className="grid gap-4">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-sm sm:grid-cols-4">
          {stats.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse bg-surface p-4 sm:p-5">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-3xl font-bold text-primary">{value}</dd>
            </div>
          ))}
        </dl>
        <Card className="min-w-0">
          <h2 className="mb-4 text-xl font-bold text-primary">Last 12 months</h2>
          <CheckinCalendar checkins={checkins} />
        </Card>
        <div className="grid items-start gap-4 md:grid-cols-2">
          <MostVisited gyms={gyms} />
          <History checkins={checkins} />
        </div>
      </div>
    </>
  );
}
