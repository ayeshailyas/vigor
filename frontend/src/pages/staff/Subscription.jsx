import { useState } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import { CancelSubscriptionDialog, ResumeSubscriptionDialog } from "../../components/dashboard/BillingDialogs";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import StatusBadge from "../../components/dashboard/StatusBadge";
import ChangePlan from "../../components/staff/ChangePlan";
import { useAuth } from "../../context/auth";
import { siteInfo } from "../../data/siteInfo";
import { isUnpaid, nextInvoice, paymentStatus } from "../../utils/billing";
import { billingPeriod, formatDate, formatMoney } from "../../utils/format";
import { gymLimit, gymUsage } from "../../utils/plans";

// Where the subscription stands, in a sentence or two.
function summary(subscription, invoice) {
  const price = formatMoney(invoice?.amount ?? subscription.monthly_price);
  const end = formatDate(subscription.end_date);
  const status = subscription.subscription_status;
  if (status === "Pending") return `Your dashboard opens when Vigor receives your first payment of ${price}.`;
  if (status === "Expired") return `Your paid month ended on ${end}, so the rest of your dashboard is closed. Pay ${price} to open it again. Your new month starts when Vigor records the payment.`;
  if (status === "Cancelled") {
    return subscription.is_open
      ? `Your subscription is cancelled and won't renew. Your dashboard stays open until ${end}.`
      : "Your subscription has ended, so the rest of your dashboard is closed. Contact Vigor to start again.";
  }
  return `You've paid until ${end}. Pay ${price} by then to keep your dashboard open.`;
}

export default function Subscription() {
  const { data, reload } = useOutletContext();
  const { user } = useAuth();
  const [changing, setChanging] = useState(false);
  const [changedTo, setChangedTo] = useState("");
  const [Dialog, setDialog] = useState(null);
  if (!user.is_manager) return <Navigate to="/staff" replace />;

  const { entity, gyms, locked, payments, plans } = data;
  // Once it's over, the last one still explains why the dashboard is closed.
  const current = data.current ?? data.subscriptions[0];
  const status = current?.subscription_status;
  const invoice = nextInvoice(current, payments);
  const paid = payments.filter((payment) => !isUnpaid(payment))
    .sort((a, b) => (b.payment_date ?? "").localeCompare(a.payment_date ?? ""));
  const email = <a href={`mailto:${siteInfo.email}`} className="font-semibold text-primary underline">{siteInfo.email}</a>;

  async function planChanged(plan) {
    await reload();
    setChangedTo(plan.plan_name);
    setChanging(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Subscription" description="Your municipality's Vigor plan and payments." />

      <Card>
        {current ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-bold text-primary">{current.plan_name}</h2>
                  <StatusBadge status={status} />
                </div>
                <p className="mt-2">
                  <span className="text-3xl font-bold">{formatMoney(current.monthly_price)}</span>
                  <span className="text-sm text-muted"> / month</span>
                </p>
                <p className="mt-2 text-sm font-medium">{locked ? gymLimit(current.max_gyms) : gymUsage(gyms, current.max_gyms).text}</p>
              </div>
              {status === "Active" && !changing && <Button onClick={() => { setChanging(true); setChangedTo(""); }}>Change plan</Button>}
              {status === "Cancelled" && Boolean(current.is_open) && <Button onClick={() => setDialog(() => ResumeSubscriptionDialog)}>Keep subscription</Button>}
            </div>
            <p className={`mt-4 ${status === "Active" ? "" : "rounded-lg border border-amber-300 bg-amber-50 p-4"}`}>{summary(current, invoice)}</p>
            <p role="status" className={changedTo ? "mt-4 text-sm font-semibold text-success" : "sr-only"}>
              {changedTo && `You're now on ${changedTo}.`}
            </p>
            {changing && (
              <ChangePlan
                entity={entity} current={current} plans={plans} gyms={gyms}
                onSaved={planChanged} onCancel={() => setChanging(false)}
              />
            )}
            {status === "Active" && !changing && (
              <div className="mt-4 border-t border-border pt-3">
                <RowAction danger onClick={() => setDialog(() => CancelSubscriptionDialog)}>Cancel subscription</RowAction>
              </div>
            )}
          </>
        ) : <p>Your municipality doesn't have a subscription. Contact Vigor to start one.</p>}
      </Card>

      {invoice && (
        <Card>
          <h2 className="text-xl font-bold text-primary">Next payment</h2>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-2xl font-bold">{formatMoney(invoice.amount, invoice.currency)}</span>
            <StatusBadge status={paymentStatus(invoice)} />
          </div>
          <p className="mt-2 text-sm">
            {status === "Active" ? `Due by ${formatDate(current.end_date)}, for ${billingPeriod(invoice)}.` : "For one month, starting when Vigor records it."}
          </p>
          <p className="mt-1 text-sm text-muted">To pay, or to ask about an invoice, email {email}.</p>
        </Card>
      )}

      <Card>
        <h2 className="text-xl font-bold text-primary">Payment history</h2>
        {paid.length === 0 && <p className="mt-4 text-muted">No payments yet.</p>}
        <ul className="mt-2 divide-y divide-border text-sm">
          {paid.map((payment) => (
            <li key={payment.payment_id} className="flex items-center gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{billingPeriod(payment)}</p>
                <p className="text-xs text-muted wrap-anywhere">
                  {[payment.payment_date && `Paid ${formatDate(payment.payment_date)}`, payment.transaction_reference].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="grid justify-items-end gap-1 sm:flex sm:items-center sm:gap-4">
                <span className="font-medium">{formatMoney(payment.amount, payment.currency)}</span>
                <StatusBadge status={paymentStatus(payment)} />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      {Dialog && <Dialog subscription={current} onSaved={reload} onClose={() => setDialog(null)} />}
    </div>
  );
}
