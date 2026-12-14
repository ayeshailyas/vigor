import { useState } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import PageHeader from "../../components/dashboard/PageHeader";
import StatusBadge from "../../components/dashboard/StatusBadge";
import ChangePlan from "../../components/staff/ChangePlan";
import { useAuth } from "../../context/auth";
import { siteInfo } from "../../data/siteInfo";
import { billingPeriod, formatDate, formatMoney, isOverdue } from "../../utils/format";
import { gymLimit, gymUsage } from "../../utils/plans";

// Why the rest of the dashboard is closed, by subscription status.
const lockedReasons = {
  Pending: "Your subscription hasn't started yet. Your dashboard opens once the first payment is received.",
  Suspended: "Your subscription is suspended, so the rest of your dashboard is closed. Pay anything outstanding, then contact Vigor to resume it.",
};
const noSubscription = "Your municipality's subscription is inactive, so the rest of your dashboard is closed. Contact Vigor to activate it.";

function paymentDetail(payment) {
  const reference = payment.transaction_reference && ` · ${payment.transaction_reference}`;
  return `${payment.payment_date ? `Paid ${formatDate(payment.payment_date)}` : "Not paid yet"}${reference || ""}`;
}

export default function Subscription() {
  const { data, reload } = useOutletContext();
  const { user } = useAuth();
  const [changing, setChanging] = useState(false);
  const [changedTo, setChangedTo] = useState("");
  if (!user.is_manager) return <Navigate to="/staff" replace />;

  const { current, entity, gyms, locked, plans } = data;
  const others = data.subscriptions.filter((item) => item !== current);
  // Overdue ones first.
  const payments = [...data.payments].sort((a, b) => isOverdue(b) - isOverdue(a));

  async function planChanged(plan) {
    await reload();
    setChangedTo(plan.plan_name);
    setChanging(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Subscription" description="Your municipality's Vigor plan and payments." />

      {locked && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4">{lockedReasons[current?.subscription_status] ?? noSubscription}</p>
      )}

      <Card>
        {current ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-bold text-primary">{current.plan_name}</h2>
                  <StatusBadge status={current.subscription_status} />
                </div>
                <p className="mt-2">
                  <span className="text-3xl font-bold">{formatMoney(current.monthly_price)}</span>
                  <span className="text-sm text-muted"> / month</span>
                </p>
                <p className="mt-2 text-sm font-medium">{locked ? gymLimit(current.max_gyms) : gymUsage(gyms, current.max_gyms).text}</p>
                <p className="mt-1 text-sm text-muted">
                  Started {formatDate(current.start_date)}{current.end_date && ` · Ends ${formatDate(current.end_date)}`}
                </p>
              </div>
              {!locked && !changing && <Button onClick={() => { setChanging(true); setChangedTo(""); }}>Change plan</Button>}
            </div>
            <p role="status" className={changedTo ? "mt-4 text-sm font-semibold text-success" : "sr-only"}>
              {changedTo && `You're now on ${changedTo}.`}
            </p>
            {changing && (
              <ChangePlan
                entity={entity} current={current} plans={plans} gyms={gyms}
                onSaved={planChanged} onCancel={() => setChanging(false)}
              />
            )}
          </>
        ) : <p>Your municipality doesn't have a current subscription.</p>}
      </Card>

      <Card>
        <h2 className="text-xl font-bold text-primary">Payments</h2>
        <p className="mt-1 text-sm text-muted">
          To pay, or to cancel your subscription, email{" "}
          <a href={`mailto:${siteInfo.email}`} className="font-semibold text-primary underline">{siteInfo.email}</a>.
        </p>
        {payments.length === 0 && <p className="mt-4 text-muted">No payments yet.</p>}
        <ul className="mt-2 divide-y divide-border text-sm">
          {payments.map((payment) => (
            <li key={payment.payment_id} className="flex items-center gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{billingPeriod(payment)}</p>
                <p className="text-xs text-muted wrap-anywhere">{paymentDetail(payment)}</p>
              </div>
              <div className="grid justify-items-end gap-1 sm:flex sm:items-center sm:gap-4">
                <span className="font-medium">{formatMoney(payment.amount, payment.currency)}</span>
                <StatusBadge status={isOverdue(payment) ? "Overdue" : payment.payment_status} />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      {others.length > 0 && (
        <Card>
          <h2 className="text-xl font-bold text-primary">Other subscriptions</h2>
          <ul className="mt-2 divide-y divide-border text-sm">
            {others.map((item) => (
              <li key={item.subscription_id} className="flex items-center gap-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{item.plan_name} · {formatMoney(item.monthly_price)} / month</p>
                  <p className="text-xs text-muted">From {formatDate(item.start_date)}{item.end_date && ` to ${formatDate(item.end_date)}`}</p>
                </div>
                <StatusBadge status={item.subscription_status} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
