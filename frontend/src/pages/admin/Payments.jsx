import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import FormDialog from "../../components/dashboard/FormDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import PaymentTable from "../../components/dashboard/PaymentTable";
import RowAction from "../../components/dashboard/RowAction";
import Select from "../../components/dashboard/Select";
import StatCard from "../../components/dashboard/StatCard";
import { api } from "../../services/api";
import { billingPeriod, formatMoney, isoDate, isOverdue } from "../../utils/format";

const STATUSES = ["Pending", "Successful", "Failed", "Refunded"];

function total(payments, status) {
  return payments
    .filter((payment) => payment.payment_status === status)
    .reduce((sum, payment) => sum + Number(payment.amount), 0);
}

function NewChargeDialog({ subscriptions, onCreated, onClose }) {
  const [selected, setSelected] = useState(String(subscriptions[0].subscription_id));
  const subscription = subscriptions.find((item) => String(item.subscription_id) === selected);
  const today = new Date();

  async function create({ amount, billing_period_start, billing_period_end }) {
    await api.post(`/api/subscriptions/${selected}/payments`, {
      amount: Number(amount),
      payment_status: "Pending",
      billing_period_start,
      billing_period_end,
    });
    await onCreated();
  }

  return (
    <FormDialog title="New charge" submitLabel="Add charge" onSubmit={create} onClose={onClose}>
      <Select
        label="Subscription" value={selected} onChange={(event) => setSelected(event.target.value)}
        options={subscriptions.map((item) => ({
          value: String(item.subscription_id),
          label: `${item.entity_name} · ${item.plan_name} (${item.subscription_status})`,
        }))}
      />
      <Input
        key={selected} label="Amount (USD)" name="amount" type="number" min="0" step="0.01"
        defaultValue={Number(subscription.monthly_price).toFixed(2)} required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Period start" name="billing_period_start" type="date" required
          defaultValue={isoDate(new Date(today.getFullYear(), today.getMonth(), 1))}
        />
        <Input
          label="Period end" name="billing_period_end" type="date" required
          defaultValue={isoDate(new Date(today.getFullYear(), today.getMonth() + 1, 0))}
        />
      </div>
      <p className="text-sm text-muted">This only records the charge as unpaid. Mark it paid once the money arrives.</p>
    </FormDialog>
  );
}

export default function Payments() {
  const { data, reload } = useOutletContext();
  const { entities, payments, subscriptions } = data;
  const [status, setStatus] = useState("All");
  const [entityId, setEntityId] = useState("All");
  const [creating, setCreating] = useState(false);
  const [change, setChange] = useState(null);

  const billable = subscriptions.filter((item) => ["Active", "Pending", "Suspended"].includes(item.subscription_status));
  const rows = payments
    .filter((payment) => status === "All" || payment.payment_status === status)
    .filter((payment) => entityId === "All" || String(payment.entity_id) === entityId);

  async function updatePayment({ transaction_reference }) {
    const body = { payment_status: change.status };
    if (change.status === "Successful") {
      body.payment_date = new Date().toISOString();
      if (transaction_reference) body.transaction_reference = transaction_reference;
    }
    await api.patch(`/api/payments/${change.payment.payment_id}`, body);
    await reload();
  }

  function renderAction(payment) {
    const choose = (next, label) => setChange({ payment, status: next, label });
    if (payment.payment_status === "Refunded") return null;
    if (payment.payment_status === "Successful") {
      return <RowAction danger onClick={() => choose("Refunded", "Mark as refunded")}>Mark refunded</RowAction>;
    }
    return (
      <>
        <RowAction onClick={() => choose("Successful", "Mark as paid")}>Mark paid</RowAction>
        {payment.payment_status === "Pending" && (
          <RowAction danger onClick={() => choose("Failed", "Mark as failed")}>Mark failed</RowAction>
        )}
      </>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Payments" description="Charges for every municipality's subscription.">
        <Button onClick={() => setCreating(true)} disabled={!billable.length}>New charge</Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Collected" value={formatMoney(total(payments, "Successful"))} note="All time" />
        <StatCard label="Unpaid" value={formatMoney(total(payments, "Pending"))} note={`${payments.filter(isOverdue).length} overdue`} />
        <StatCard label="Failed" value={formatMoney(total(payments, "Failed"))} note="All time" />
      </div>

      <Card>
        <div className="flex flex-wrap gap-4">
          <Select
            inline label="Status" value={status} onChange={(event) => setStatus(event.target.value)}
            options={[{ value: "All", label: "All statuses" }, ...STATUSES]}
          />
          <Select
            inline label="Municipality" value={entityId} onChange={(event) => setEntityId(event.target.value)}
            options={[
              { value: "All", label: "All" },
              ...entities.map((entity) => ({ value: String(entity.entity_id), label: entity.entity_name })),
            ]}
          />
        </div>
        <PaymentTable payments={rows} renderAction={renderAction} />
      </Card>

      {creating && <NewChargeDialog subscriptions={billable} onCreated={reload} onClose={() => setCreating(false)} />}
      {change && (
        <FormDialog
          title={`${change.label}?`} submitLabel={change.label} danger={change.status !== "Successful"}
          onSubmit={updatePayment} onClose={() => setChange(null)}
        >
          <p className="text-sm">
            {change.payment.entity_name} · {formatMoney(change.payment.amount, change.payment.currency)} · {billingPeriod(change.payment)}
          </p>
          {change.status === "Successful" && (
            <Input label="Transaction reference (optional)" name="transaction_reference" maxLength={255} />
          )}
          <p className="text-sm text-muted">
            {change.status === "Successful" && change.payment.subscription_status === "Pending"
              ? "This also activates their pending subscription."
              : "This only updates Vigor's records. It doesn't move any money."}
          </p>
        </FormDialog>
      )}
    </div>
  );
}
