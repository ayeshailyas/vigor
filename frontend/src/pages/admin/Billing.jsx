import { useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { UndoPaymentDialog } from "../../components/dashboard/BillingDialogs";
import ExportButton from "../../components/dashboard/ExportButton";
import ListSection from "../../components/dashboard/ListSection";
import PageHeader from "../../components/dashboard/PageHeader";
import PaymentRow from "../../components/dashboard/PaymentRow";
import RowAction from "../../components/dashboard/RowAction";
import Select from "../../components/dashboard/Select";
import StatCard from "../../components/dashboard/StatCard";
import StatusBadge from "../../components/dashboard/StatusBadge";
import SubscriptionActions from "../../components/dashboard/SubscriptionActions";
import { isDueSoon, isUnpaid, latestPaid, nextInvoice, paidUntil, shownSubscription } from "../../utils/billing";
import { formatMoney } from "../../utils/format";
import { paymentSheet, subscriptionSheet } from "../../utils/reports";

const PAYMENTS_SHOWN = 10;
const statusOf = ({ subscription }) => subscription?.subscription_status;

// The ones to chase come first: expired, then waiting to start, then by when their paid time ends.
function urgency(row) {
  const group = { Expired: 0, Pending: 1, Active: 2, Cancelled: 3 }[statusOf(row)] ?? 4;
  return `${group} ${row.subscription?.end_date ?? ""} ${row.entity.entity_name}`;
}

export default function Billing() {
  const { data, reload } = useOutletContext();
  const { entities, payments, plans } = data;
  const [params, setParams] = useSearchParams();
  const [showAll, setShowAll] = useState(false);
  // The payment being undone.
  const [undoing, setUndoing] = useState(null);
  // ?city= holds the chosen city, so other pages can link to it.
  const entityId = entities.some((entity) => String(entity.entity_id) === params.get("city")) ? params.get("city") : "All";
  const isShown = (item) => entityId === "All" || String(item.entity_id) === entityId;

  const rows = entities.filter(isShown).map((entity) => ({
    entity, subscription: shownSubscription(entity), invoice: nextInvoice(entity.current, payments),
  })).sort((a, b) => urgency(a).localeCompare(urgency(b)));
  const paid = payments.filter((payment) => isShown(payment) && !isUnpaid(payment))
    .sort((a, b) => (b.payment_date ?? "").localeCompare(a.payment_date ?? ""));
  const undoable = new Set(
    entities.filter(({ current }) => current && current.subscription_status !== "Cancelled")
      .map(({ current }) => latestPaid(current, payments)?.payment_id),
  );

  function stat(test) {
    const matching = rows.filter((row) => row.invoice && test(row));
    const total = matching.reduce((sum, { invoice }) => sum + Number(invoice.amount), 0);
    return { value: formatMoney(total), note: `${matching.length} ${matching.length === 1 ? "city" : "cities"}` };
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Billing" description="Cities pay for a month at a time. Recording a payment adds a month and creates the next invoice.">
        <div className="flex flex-wrap items-center gap-4">
          <Select
            inline label="Municipality" value={entityId} onChange={(event) => setParams(event.target.value === "All" ? {} : { city: event.target.value }, { replace: true })}
            options={[
              { value: "All", label: "All" },
              ...entities.map((entity) => ({ value: String(entity.entity_id), label: entity.entity_name })),
            ]}
          />
          {/* Exports every subscription and payment of the chosen city, including ended ones. */}
          <ExportButton
            name="billing"
            getSheets={() => [
              subscriptionSheet(entities.filter(isShown).flatMap((entity) => entity.subscriptions.map((subscription) => ({ entity, subscription })))),
              paymentSheet(payments.filter(isShown)),
            ]}
          />
        </div>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Expired" {...stat((row) => statusOf(row) === "Expired")} />
        <StatCard label="Waiting for a first payment" {...stat((row) => statusOf(row) === "Pending")} />
        <StatCard label="Due in the next 7 days" {...stat((row) => isDueSoon(row.subscription))} />
      </div>

      <ListSection title="Subscriptions" empty="No municipalities yet.">
        {rows.map((row) => {
          const { entity, subscription, invoice } = row;
          return (
            <li
              key={entity.entity_id}
              className="grid gap-x-6 gap-y-2 px-5 py-4 text-sm md:grid-cols-[minmax(0,4fr)_minmax(0,4fr)_7rem] md:items-center xl:grid-cols-[minmax(0,4fr)_minmax(0,3fr)_7rem_19rem]"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="text-base font-semibold text-primary wrap-anywhere">
                  <Link to={`/admin/municipalities/${entity.entity_id}`} className="underline-offset-4 hover:underline">{entity.entity_name}</Link>
                </h3>
                <StatusBadge status={isDueSoon(subscription) ? "Due soon" : statusOf(row) ?? "Inactive"} />
              </div>
              <div>
                {subscription ? (
                  <>
                    <p>{subscription.plan_name} plan</p>
                    <p className="text-muted">{paidUntil(subscription)}</p>
                  </>
                ) : <p className="text-muted">No subscription</p>}
              </div>
              <div className="flex flex-wrap items-baseline gap-x-2 md:block">
                {invoice && (
                  <>
                    <p className="font-semibold">{formatMoney(invoice.amount, invoice.currency)}</p>
                    <p className="text-muted">next payment</p>
                  </>
                )}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 md:col-span-3 xl:col-span-1 xl:justify-end">
                <SubscriptionActions entity={entity} payments={payments} plans={plans} reload={reload} />
              </div>
            </li>
          );
        })}
      </ListSection>

      <div>
        <ListSection title="Payments received" count={paid.length} empty="No payments to show.">
          {(showAll ? paid : paid.slice(0, PAYMENTS_SHOWN)).map((payment) => (
            <PaymentRow key={payment.payment_id} payment={payment}>
              {undoable.has(payment.payment_id) && (
                <RowAction danger onClick={() => setUndoing(payment)} aria-label={`Undo ${payment.entity_name}'s payment`}>Undo</RowAction>
              )}
            </PaymentRow>
          ))}
        </ListSection>
        {!showAll && paid.length > PAYMENTS_SHOWN && (
          <div className="mt-3"><RowAction onClick={() => setShowAll(true)}>Show all {paid.length}</RowAction></div>
        )}
      </div>

      {undoing && <UndoPaymentDialog payment={undoing} onSaved={reload} onClose={() => setUndoing(null)} />}
    </div>
  );
}
