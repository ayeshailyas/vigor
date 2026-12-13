import { Link, useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import GymOverview from "../../components/dashboard/GymOverview";
import PageHeader from "../../components/dashboard/PageHeader";
import StatCard from "../../components/dashboard/StatCard";
import StatusBadge from "../../components/dashboard/StatusBadge";
import { daysSince, formatMoney, isOpen, isOverdue } from "../../utils/format";

const STALE_AFTER_DAYS = 7;

function attentionItems({ entities, payments, planRequests, requests }) {
  return [
    ...(planRequests ?? []).filter((item) => item.request_status === "Pending").map((item) => ({
      id: `plan-request-${item.plan_request_id}`,
      status: "New",
      text: `${item.city_name} wants to start the ${item.plan_name} plan`,
      to: "/admin/requests",
    })),
    ...payments.filter((payment) => isOverdue(payment) || payment.payment_status === "Failed").map((payment) => ({
      id: `payment-${payment.payment_id}`,
      status: isOverdue(payment) ? "Overdue" : "Failed",
      text: `${payment.entity_name}: ${formatMoney(payment.amount, payment.currency)} payment`,
      to: "/admin/payments",
    })),
    ...entities.filter((entity) => entity.current?.subscription_status !== "Active").map((entity) => ({
      id: `entity-${entity.entity_id}`,
      status: entity.current?.subscription_status ?? "No subscription",
      text: `${entity.entity_name} has no active subscription`,
      to: "/admin/subscriptions",
    })),
    ...requests
      .filter((request) => isOpen(request) && daysSince(request.submitted_at) >= STALE_AFTER_DAYS)
      .map((request) => ({
        id: `request-${request.request_id}`,
        status: request.request_status,
        text: `${request.gym_name}: report open for ${daysSince(request.submitted_at)} days`,
        to: "/admin/maintenance",
      })),
  ];
}

export default function Dashboard() {
  const { data } = useOutletContext();
  const { entities, gyms, payments, requests, subscriptions } = data;
  const active = subscriptions.filter((item) => item.subscription_status === "Active");
  const monthlyRevenue = active.reduce((sum, item) => sum + Number(item.monthly_price), 0);
  const unpaid = payments.filter((payment) => payment.payment_status === "Pending");
  const attention = attentionItems(data);

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" description="Subscriptions, payments, and gym upkeep across every municipality." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Monthly revenue" value={formatMoney(monthlyRevenue)} note="From active subscriptions" to="/admin/subscriptions" />
        <StatCard label="Active subscriptions" value={active.length} note={`Of ${entities.length} municipalities`} to="/admin/subscriptions" />
        <StatCard label="Unpaid charges" value={unpaid.length} note={`${unpaid.filter(isOverdue).length} overdue`} to="/admin/payments" />
        <StatCard label="Open reports" value={requests.filter(isOpen).length} note={`Across ${gyms.length} gyms`} to="/admin/maintenance" />
      </div>

      <Card>
        <h2 className="text-xl font-bold text-primary">Needs attention</h2>
        {attention.length === 0 ? (
          <p className="mt-4 text-muted">Nothing right now.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border text-sm">
            {attention.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="w-32"><StatusBadge status={item.status} /></span>
                <span className="flex-1">{item.text}</span>
                <Link to={item.to} className="font-semibold text-primary underline-offset-4 hover:underline">
                  View<span className="sr-only"> {item.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <GymOverview gyms={gyms} entities={entities} requests={requests} />
    </div>
  );
}
