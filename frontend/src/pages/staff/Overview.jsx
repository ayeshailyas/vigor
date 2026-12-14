import { Link, useOutletContext } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import Card from "../../components/Card";
import PageHeader from "../../components/dashboard/PageHeader";
import StatCard from "../../components/dashboard/StatCard";
import StatusBadge from "../../components/dashboard/StatusBadge";
import { useAuth } from "../../context/auth";
import { isDueSoon, nextInvoice } from "../../utils/billing";
import { daysAgo, equipmentName, formatDate, formatMoney, isOpen } from "../../utils/format";

const MAX_ITEMS = 5;

export default function Overview() {
  const { data } = useOutletContext();
  const { user } = useAuth();
  const { entity, gyms, maxGyms, requests } = data;
  const countOf = (status) => requests.filter((item) => item.request_status === status).length;
  const openGyms = gyms.filter((gym) => gym.is_active).length;
  const closedGyms = gyms.length - openGyms;
  const gymNote = [closedGyms > 0 && `${closedGyms} closed`, maxGyms && `Your plan allows ${maxGyms} open`].filter(Boolean).join(" · ");
  // Only managers get the subscription.
  const { current } = data;
  const cancelled = current?.subscription_status === "Cancelled";

  const waiting = requests.filter(isOpen).sort((a, b) => a.submitted_at.localeCompare(b.submitted_at));

  return (
    <div className="grid gap-6">
      <div className="-mb-6"><PageHeader title={`Hi, ${user.first_name}`} tabTitle="Overview" description={entity.entity_name} /></div>

      {(cancelled || isDueSoon(current)) && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4">
          {cancelled
            ? `Your subscription is cancelled, so this dashboard closes after ${formatDate(current.end_date)}.`
            : `Your next payment of ${formatMoney(nextInvoice(current, data.payments)?.amount ?? current.monthly_price)} is due by ${formatDate(current.end_date)}.`}{" "}
          <Link to="/staff/subscription" className="font-semibold text-primary underline">See subscription</Link>
        </p>
      )}

      {gyms.length === 0 && (
        <Card>
          <h2 className="text-xl font-bold text-primary">Add your first gym</h2>
          <p className="mt-1 text-sm text-muted">It shows on Vigor's map as soon as you save it, and members can start reporting problems there.</p>
          <Link to="/staff/gyms/new" className="mt-3 inline-block font-semibold text-primary underline">Add a gym</Link>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Pending requests" value={countOf("Pending")} note="Waiting to be picked up" to="/staff/maintenance#pending" />
        <StatCard label="In progress" value={countOf("In Progress")} note="Being worked on" to="/staff/maintenance#in-progress" />
        <StatCard label="Open gyms" value={openGyms} note={gymNote} to="/staff/gyms" />
      </div>

      <Card className="min-w-0">
        <h2 className="text-xl font-bold text-primary">Waiting longest</h2>
        {waiting.length === 0 ? <p className="mt-4 text-muted">No open requests.</p> : (
          <ul className="mt-2 divide-y divide-border text-sm">
            {waiting.slice(0, MAX_ITEMS).map((request) => (
              <li key={request.request_id}>
                <Link to={`/staff/maintenance#request-${request.request_id}`} className="group flex items-center gap-3 py-3">
                  {/* Phones get the badge under the text, so it doesn't squeeze it. */}
                  <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <span className="min-w-0">
                      <span className="block font-medium wrap-anywhere group-hover:text-primary group-hover:underline">{request.description}</span>
                      <span className="block text-xs text-muted">{request.gym_name} · {equipmentName(request)} · {daysAgo(request.submitted_at)}</span>
                    </span>
                    <StatusBadge status={request.request_status} />
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {waiting.length > MAX_ITEMS && (
          <Link to="/staff/maintenance" className="mt-3 inline-block text-sm font-semibold text-primary underline">See all {waiting.length}</Link>
        )}
      </Card>
    </div>
  );
}
