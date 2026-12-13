import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import {
  NewChargeDialog, NewSubscriptionDialog, PaymentDialog, SubscriptionStatusDialog,
} from "../../components/dashboard/BillingDialogs";
import ExportButton from "../../components/dashboard/ExportButton";
import PageHeader from "../../components/dashboard/PageHeader";
import PaymentTable from "../../components/dashboard/PaymentTable";
import RowAction from "../../components/dashboard/RowAction";
import Select from "../../components/dashboard/Select";
import StatCard from "../../components/dashboard/StatCard";
import StatusBadge from "../../components/dashboard/StatusBadge";
import Table from "../../components/dashboard/Table";
import { formatDate, formatMoney, isOverdue } from "../../utils/format";
import { paymentSheet, subscriptionSheet } from "../../utils/reports";

const PAYMENT_STATUSES = ["Pending", "Successful", "Failed", "Refunded"];
const isLive = (item) => ["Pending", "Active", "Suspended"].includes(item.subscription_status);
const total = (payments) => payments.reduce((sum, payment) => sum + Number(payment.amount), 0);

export default function Billing() {
  const { data, reload } = useOutletContext();
  const { entities, payments, plans } = data;
  const [entityId, setEntityId] = useState("All");
  const [showEnded, setShowEnded] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState("All");
  // The open dialog: { type: "subscribe" | "charge" | "status" | "payment", ... }
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);

  const shown = entities.filter((entity) => entityId === "All" || String(entity.entity_id) === entityId);
  const cityPayments = payments.filter((payment) => entityId === "All" || String(payment.entity_id) === entityId);
  const unpaid = cityPayments.filter((payment) => payment.payment_status === "Pending");
  const overdue = unpaid.filter(isOverdue);
  const failed = cityPayments.filter((payment) => payment.payment_status === "Failed");

  const shownPayments = cityPayments.filter((payment) => paymentStatus === "All" || payment.payment_status === paymentStatus);

  // One row per subscription, and one for each municipality without a live one.
  const rows = shown.flatMap((entity) => [
    ...(entity.subscriptions.some(isLive) ? [] : [{ entity, subscription: null }]),
    ...entity.subscriptions
      .filter((item) => showEnded || isLive(item))
      .map((subscription) => ({ entity, subscription })),
  ]);

  function renderPaymentAction(payment) {
    const open = (status) => setDialog({ type: "payment", payment, status });
    if (payment.payment_status === "Refunded") return null;
    if (payment.payment_status === "Successful") {
      return <RowAction danger onClick={() => open("Refunded")}>Mark refunded</RowAction>;
    }
    return (
      <>
        <RowAction onClick={() => open("Successful")}>Mark paid</RowAction>
        {payment.payment_status === "Pending" && <RowAction danger onClick={() => open("Failed")}>Mark failed</RowAction>}
      </>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Billing" description="Each municipality's subscription and its payments. Add a charge for each month.">
        <div className="flex flex-wrap items-center gap-4">
          <Select
            inline label="Municipality" value={entityId} onChange={(event) => setEntityId(event.target.value)}
            options={[
              { value: "All", label: "All" },
              ...entities.map((entity) => ({ value: String(entity.entity_id), label: entity.entity_name })),
            ]}
          />
          {/* Exports what the filters on this page are showing. */}
          <ExportButton name="billing" getSheets={() => [subscriptionSheet(rows), paymentSheet(shownPayments)]} />
        </div>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Unpaid" value={formatMoney(total(unpaid))} note={`${unpaid.length} ${unpaid.length === 1 ? "charge" : "charges"}`} />
        <StatCard label="Overdue" value={formatMoney(total(overdue))} note="Unpaid after the billing period ended" />
        <StatCard label="Failed" value={formatMoney(total(failed))} note="All time" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-primary">Subscriptions</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showEnded} onChange={(event) => setShowEnded(event.target.checked)} className="h-4 w-4 accent-primary" />
            Show ended
          </label>
        </div>
        <Table headers={["Municipality", "Plan", "Price", "Status", "Started", "Ends", "Actions"]} empty="No municipalities yet.">
          {rows.map(({ entity, subscription }) => (
            <tr key={subscription ? `subscription-${subscription.subscription_id}` : `entity-${entity.entity_id}`}>
              <td className="font-medium">{entity.entity_name}</td>
              <td>{subscription?.plan_name ?? "—"}</td>
              <td className="whitespace-nowrap">{subscription ? `${formatMoney(subscription.monthly_price)}/mo` : "—"}</td>
              <td><StatusBadge status={subscription?.subscription_status ?? "No subscription"} /></td>
              <td className="whitespace-nowrap">{formatDate(subscription?.start_date)}</td>
              <td className="whitespace-nowrap">{formatDate(subscription?.end_date)}</td>
              <td>
                <div className="flex gap-4">
                  {!subscription && (
                    <RowAction onClick={() => setDialog({ type: "subscribe", entity })}>Add subscription</RowAction>
                  )}
                  {subscription && isLive(subscription) && (
                    <>
                      <RowAction onClick={() => setDialog({ type: "charge", subscription })}>Add charge</RowAction>
                      <RowAction onClick={() => setDialog({ type: "status", subscription })}>Change status</RowAction>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-primary">Payments</h2>
          <Select
            inline label="Status" value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}
            options={[{ value: "All", label: "All statuses" }, ...PAYMENT_STATUSES]}
          />
        </div>
        <PaymentTable
          payments={shownPayments} showCity renderAction={renderPaymentAction}
        />
      </Card>

      {dialog?.type === "subscribe" && (
        <NewSubscriptionDialog entity={dialog.entity} plans={plans.filter((plan) => plan.is_active)} onSaved={reload} onClose={close} />
      )}
      {dialog?.type === "charge" && <NewChargeDialog subscription={dialog.subscription} onSaved={reload} onClose={close} />}
      {dialog?.type === "status" && <SubscriptionStatusDialog subscription={dialog.subscription} onSaved={reload} onClose={close} />}
      {dialog?.type === "payment" && (
        <PaymentDialog payment={dialog.payment} status={dialog.status} onSaved={reload} onClose={close} />
      )}
    </div>
  );
}
