import Input from "../Input";
import FormDialog from "./FormDialog";
import OptionDialog from "./OptionDialog";
import Select from "./Select";
import { api } from "../../services/api";
import { billingPeriod, formatMoney, isoDate } from "../../utils/format";

export function NewSubscriptionDialog({ entity, plans, onSaved, onClose }) {
  async function create({ plan, start_date }) {
    await api.post(`/api/municipal-entities/${entity.entity_id}/subscriptions`, { plan_id: Number(plan), start_date });
    await onSaved();
  }

  return (
    <FormDialog
      title={`New subscription for ${entity.entity_name}`} submitLabel="Create subscription"
      submitDisabled={!plans.length} onSubmit={create} onClose={onClose}
    >
      <Select
        label="Plan" name="plan"
        options={plans.map((plan) => ({
          value: String(plan.plan_id),
          label: `${plan.plan_name} · ${formatMoney(plan.monthly_price)}/month`,
        }))}
      />
      <Input label="Start date" name="start_date" type="date" defaultValue={isoDate()} required />
      <p className="text-sm text-muted">
        It starts as Pending and becomes active when you mark its first charge paid.
      </p>
    </FormDialog>
  );
}

export function NewChargeDialog({ subscription, onSaved, onClose }) {
  const today = new Date();

  async function create({ amount, billing_period_start, billing_period_end }) {
    await api.post(`/api/subscriptions/${subscription.subscription_id}/payments`, {
      amount: Number(amount),
      payment_status: "Pending",
      billing_period_start,
      billing_period_end,
    });
    await onSaved();
  }

  return (
    <FormDialog title={`Charge ${subscription.entity_name}`} submitLabel="Add charge" onSubmit={create} onClose={onClose}>
      <p className="text-sm">{subscription.plan_name} plan · {formatMoney(subscription.monthly_price)}/month</p>
      <Input
        label="Amount (USD)" name="amount" type="number" min="0" step="0.01"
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
      <p className="text-sm text-muted">
        This records the charge as unpaid, and the city's managers see it on their Subscription page. Vigor doesn't send an invoice, so send it yourself, then mark the charge paid once the money arrives.
      </p>
    </FormDialog>
  );
}

const paymentChanges = {
  Successful: "Mark as paid",
  Failed: "Mark as failed",
  Refunded: "Mark as refunded",
};

// Moves a payment to `status`: "Successful", "Failed", or "Refunded".
export function PaymentDialog({ payment, status, onSaved, onClose }) {
  const isPaid = status === "Successful";

  async function update({ received_on, transaction_reference }) {
    const body = { payment_status: status };
    if (isPaid) {
      // Noon local time, so the date stays in the right month in any time zone.
      body.payment_date = new Date(`${received_on}T12:00:00`).toISOString();
      if (transaction_reference) body.transaction_reference = transaction_reference;
    }
    await api.patch(`/api/payments/${payment.payment_id}`, body);
    await onSaved();
  }

  return (
    <FormDialog title={`${paymentChanges[status]}?`} submitLabel={paymentChanges[status]} danger={!isPaid} onSubmit={update} onClose={onClose}>
      <p className="text-sm">
        {payment.entity_name} · {formatMoney(payment.amount, payment.currency)} · {billingPeriod(payment)}
      </p>
      {isPaid && (
        <>
          <Input label="Date received" name="received_on" type="date" defaultValue={isoDate()} max={isoDate()} required />
          <Input label="Transaction reference (optional)" name="transaction_reference" maxLength={255} />
        </>
      )}
      <p className="text-sm text-muted">
        {isPaid && payment.subscription_status === "Pending"
          ? "This also activates their pending subscription."
          : "This only updates Vigor's records. It doesn't move any money."}
      </p>
    </FormDialog>
  );
}

const statusChanges = [
  {
    label: "Activate without payment",
    from: ["Pending"],
    status: "Active",
    text: "For special arrangements. Normally the first payment activates it.",
  },
  {
    label: "Suspend",
    from: ["Active"],
    status: "Suspended",
    text: "A pause you can undo, for example while a payment is late. It stops counting toward monthly revenue, and locks the dashboard. Managers can still see the Subscription page.",
  },
  { label: "Resume", from: ["Suspended"], status: "Active", text: "Ends the pause. Staff get their dashboard back." },
  {
    label: "Cancel subscription",
    from: ["Pending", "Active", "Suspended"],
    danger: true,
    text: "Ends it today, for good, and staff lose access to their dashboard. To switch plans or come back, cancel this one and add a new subscription.",
  },
];

export function SubscriptionStatusDialog({ subscription, onSaved, onClose }) {
  const path = `/api/subscriptions/${subscription.subscription_id}`;
  const options = statusChanges
    .filter((change) => change.from.includes(subscription.subscription_status))
    .map((change) => ({
      ...change,
      onSubmit: async () => {
        // Cancelling has its own endpoint, which also sets the end date.
        if (change.status) await api.patch(`${path}/status`, { subscription_status: change.status });
        else await api.delete(path);
        await onSaved();
      },
    }));

  return (
    <OptionDialog title={`Change ${subscription.entity_name}'s subscription`} options={options} onClose={onClose}>
      <p className="text-sm">{subscription.plan_name} plan · currently {subscription.subscription_status.toLowerCase()}</p>
    </OptionDialog>
  );
}
