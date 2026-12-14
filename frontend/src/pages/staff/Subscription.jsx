import { useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import PageHeader from "../../components/dashboard/PageHeader";
import PaymentTable from "../../components/dashboard/PaymentTable";
import StatusBadge from "../../components/dashboard/StatusBadge";
import Table from "../../components/dashboard/Table";
import { formatDate, formatMoney } from "../../utils/format";
import { gymLimit } from "../../utils/plans";

// Why the rest of the dashboard is closed, by subscription status.
const lockedReasons = {
  Pending: "Your subscription hasn't started yet. Your dashboard opens once the first payment is received.",
  Suspended: "Your subscription is suspended, so the rest of your dashboard is closed. Pay anything outstanding, then contact Vigor to resume it.",
};
const noSubscription = "Your municipality's subscription is inactive, so the rest of your dashboard is closed. Contact Vigor to activate it.";

export default function Subscription() {
  const { data } = useOutletContext();
  const { current, locked, payments, subscriptions } = data;
  const others = subscriptions.filter((item) => item !== current);

  return (
    <div className="space-y-6">
      <PageHeader title="Subscription" description="Your municipality's Vigor plan. Contact Vigor to change it." />

      {locked && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4">{lockedReasons[current?.subscription_status] ?? noSubscription}</p>
      )}

      <Card>
        {current ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-bold text-primary">{current.plan_name}</h2>
              <StatusBadge status={current.subscription_status} />
            </div>
            <p className="mt-2">
              <span className="text-3xl font-bold">{formatMoney(current.monthly_price)}</span>
              <span className="text-sm text-muted"> / month</span>
            </p>
            <p className="mt-2 text-sm font-medium">{gymLimit(current.max_gyms)}</p>
            <p className="mt-2 text-sm text-muted">
              Started {formatDate(current.start_date)}{current.end_date && ` · Ends ${formatDate(current.end_date)}`}
            </p>
          </>
        ) : <p>Your municipality doesn't have a current subscription.</p>}
      </Card>

      <Card>
        <h2 className="text-xl font-bold text-primary">Payments</h2>
        <PaymentTable payments={payments} />
      </Card>

      {others.length > 0 && (
        <Card>
          <h2 className="text-xl font-bold text-primary">Other subscriptions</h2>
          <Table headers={["Plan", "Price", "Status", "Started", "Ended"]}>
            {others.map((item) => (
              <tr key={item.subscription_id}>
                <td className="font-medium">{item.plan_name}</td>
                <td>{formatMoney(item.monthly_price)}/mo</td>
                <td><StatusBadge status={item.subscription_status} /></td>
                <td>{formatDate(item.start_date)}</td>
                <td>{formatDate(item.end_date)}</td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  );
}
