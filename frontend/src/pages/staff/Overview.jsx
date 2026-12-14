import { Link, useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import PageHeader from "../../components/dashboard/PageHeader";
import StatCard from "../../components/dashboard/StatCard";
import StatusBadge from "../../components/dashboard/StatusBadge";
import { useAuth } from "../../context/auth";
import { daysSince, formatMoney, isOpen } from "../../utils/format";

const MAX_REPORTS = 5;

export default function Overview() {
  const { data } = useOutletContext();
  const { user } = useAuth();
  const { current, entity, gyms, requests } = data;
  const open = requests.filter(isOpen).sort((a, b) => a.submitted_at.localeCompare(b.submitted_at));
  // "Needs Repair" sorts ahead of "Poor".
  const worn = gyms
    .flatMap((gym) => gym.inventory.map((item) => ({ ...item, gym })))
    .filter((item) => item.condition_status === "Needs Repair" || item.condition_status === "Poor")
    .sort((a, b) => a.condition_status.localeCompare(b.condition_status));
  const closedGyms = gyms.filter((gym) => !gym.is_active).length;
  const countOf = (status) => open.filter((item) => item.request_status === status).length;

  return (
    <div className="space-y-6">
      <PageHeader title={`Hi, ${user.first_name}`} tabTitle="Overview" description={entity.entity_name} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="New reports" value={countOf("Pending")} note="Waiting to be picked up" to="/staff/maintenance" />
        <StatCard label="In progress" value={countOf("In Progress")} note="Being worked on" to="/staff/maintenance" />
        <StatCard label="Gyms" value={gyms.length} note={closedGyms ? `${closedGyms} closed` : "All open"} to="/staff/gyms" />
        <StatCard
          label="Subscription" value={current?.plan_name ?? "None"} to="/staff/subscription"
          note={current ? `${current.subscription_status} · ${formatMoney(current.monthly_price)}/month` : "No current plan"}
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-xl font-bold text-primary">Oldest open reports</h2>
            <Link to="/staff/maintenance" className="text-sm font-semibold text-primary underline">See all</Link>
          </div>
          {open.length === 0 ? <p className="mt-4 text-muted">No open reports.</p> : (
            <ul className="mt-2 divide-y divide-border text-sm">
              {open.slice(0, MAX_REPORTS).map((request) => (
                <li key={request.request_id} className="py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium">{request.gym_name}</p>
                    <StatusBadge status={request.request_status} />
                  </div>
                  <p className="mt-1">{request.description}</p>
                  <p className="mt-1 text-xs text-muted">{request.equipment_name} · reported {daysSince(request.submitted_at)} days ago</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-xl font-bold text-primary">Equipment in bad shape</h2>
            <Link to="/staff/gyms" className="text-sm font-semibold text-primary underline">Update</Link>
          </div>
          {worn.length === 0 ? <p className="mt-4 text-muted">Everything is in good or fair condition.</p> : (
            <ul className="mt-2 divide-y divide-border text-sm">
              {worn.map((item) => (
                <li key={`${item.gym.gym_id}-${item.equipment_type_id}`} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium">{item.equipment_name}</p>
                    <p className="text-xs text-muted">{item.gym.gym_name}</p>
                  </div>
                  <StatusBadge status={item.condition_status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
