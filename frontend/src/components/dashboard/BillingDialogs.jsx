import Input from "../Input";
import FormDialog from "./FormDialog";
import Select from "./Select";
import { api } from "../../services/api";
import { billingPeriod, formatDate, formatMoney, isoDate } from "../../utils/format";
import { gymLimit } from "../../utils/plans";

// The plans a city can move to. Ones with room for fewer gyms than it has open can't be chosen.
function PlanDialog({ entity, plans, label, children, ...dialog }) {
  const openGyms = entity.gyms.filter((gym) => gym.is_active).length;
  const options = plans.map((plan) => {
    const tooSmall = Boolean(plan.max_gyms) && openGyms > plan.max_gyms;
    const text = `${plan.plan_name} · ${formatMoney(plan.monthly_price)}/month · ${gymLimit(plan.max_gyms)}`;
    return { value: String(plan.plan_id), label: tooSmall ? `${text} (too small)` : text, disabled: tooSmall };
  });

  return (
    <FormDialog submitDisabled={options.every((option) => option.disabled)} {...dialog}>
      <p className="text-sm">{entity.entity_name} has {openGyms} open {openGyms === 1 ? "gym" : "gyms"}.</p>
      <Select label={label} name="plan" defaultValue={options.find((option) => !option.disabled)?.value} options={options} />
      {children}
    </FormDialog>
  );
}

// Records that a city paid its next invoice, which adds a month to its subscription.
export function RecordPaymentDialog({ subscription, invoice, onSaved, onClose }) {
  const status = subscription.subscription_status;

  async function record({ received_on, transaction_reference }) {
    await api.patch(`/api/payments/${invoice.payment_id}`, {
      payment_status: "Successful",
      // Noon local time, so the date stays in the right month in any time zone.
      payment_date: new Date(`${received_on}T12:00:00`).toISOString(),
      transaction_reference: transaction_reference || null,
    });
    await onSaved();
  }

  return (
    <FormDialog title={`Record ${subscription.entity_name}'s payment`} submitLabel="Record payment" onSubmit={record} onClose={onClose}>
      <p><span className="text-2xl font-bold">{formatMoney(invoice.amount, invoice.currency)}</span> <span className="text-sm text-muted">{subscription.plan_name} plan, one month</span></p>
      <Input label="Date received" name="received_on" type="date" defaultValue={isoDate()} max={isoDate()} required />
      <Input label="Reference (optional)" name="transaction_reference" maxLength={255} placeholder="Check or transfer number" />
      <p className="text-sm text-muted">
        {status === "Active"
          ? `This pays for ${billingPeriod(invoice)} and creates the next invoice.`
          : `Their dashboard opens right away. The month starts today${status === "Expired" ? ", not when the last one ended" : ""}.`}
      </p>
    </FormDialog>
  );
}

export function UndoPaymentDialog({ payment, onSaved, onClose }) {
  async function undo() {
    await api.patch(`/api/payments/${payment.payment_id}`, { payment_status: "Pending" });
    await onSaved();
  }

  return (
    <FormDialog title="Undo this payment?" submitLabel="Undo payment" danger onSubmit={undo} onClose={onClose}>
      <p className="text-sm">{payment.entity_name} · {formatMoney(payment.amount, payment.currency)} · {billingPeriod(payment)}</p>
      <p className="text-sm text-muted">
        For payments recorded by mistake. The invoice goes back to unpaid and the month it added is taken off, which can close their dashboard.
      </p>
    </FormDialog>
  );
}

export function ChangePlanDialog({ entity, plans, onSaved, onClose }) {
  const { current } = entity;

  async function change({ plan }) {
    await api.put(`/api/municipal-entities/${entity.entity_id}/subscription`, { plan_id: Number(plan) });
    await onSaved();
  }

  return (
    <PlanDialog
      title={`Change ${entity.entity_name}'s plan`} submitLabel="Change plan" label="New plan" entity={entity}
      plans={plans.filter((plan) => plan.is_active && plan.plan_id !== current.plan_id)} onSubmit={change} onClose={onClose}
    >
      <p className="text-sm text-muted">
        They're on {current.plan_name} at {formatMoney(current.monthly_price)} a month. The new gym limit applies today, and the new price from the next payment.
      </p>
    </PlanDialog>
  );
}

// For managers too. Before the first payment it cancels the setup, which only admins can do.
export function CancelSubscriptionDialog({ subscription, onSaved, onClose }) {
  const status = subscription.subscription_status;
  const text = {
    Pending: "Their invoice is removed. You can start a new subscription for them later.",
    Expired: "It's already expired, so the dashboard stays closed. The unpaid invoice is removed.",
  }[status] ?? `It won't renew. The dashboard stays open until ${formatDate(subscription.end_date)}, and you can undo this until then. Gyms stay listed on Vigor afterwards, but members can't report problems there.`;

  async function cancel() {
    await api.delete(`/api/subscriptions/${subscription.subscription_id}`);
    await onSaved();
  }

  return (
    <FormDialog
      title={status === "Pending" ? `Cancel ${subscription.entity_name}'s setup?` : "Cancel subscription?"}
      submitLabel={status === "Pending" ? "Cancel setup" : "Cancel subscription"} danger onSubmit={cancel} onClose={onClose}
    >
      <p className="text-sm">{subscription.entity_name} · {subscription.plan_name} plan</p>
      <p className="text-sm text-muted">{text}</p>
    </FormDialog>
  );
}

export function ResumeSubscriptionDialog({ subscription, onSaved, onClose }) {
  async function resume() {
    await api.post(`/api/subscriptions/${subscription.subscription_id}/resume`);
    await onSaved();
  }

  return (
    <FormDialog title="Keep this subscription?" submitLabel="Keep subscription" onSubmit={resume} onClose={onClose}>
      <p className="text-sm">{subscription.entity_name} · {subscription.plan_name} plan</p>
      <p className="text-sm text-muted">
        This undoes the cancellation. The next payment of {formatMoney(subscription.monthly_price)} is due by {formatDate(subscription.end_date)}.
      </p>
    </FormDialog>
  );
}

// For a city whose last subscription has ended.
export function StartSubscriptionDialog({ entity, plans, onSaved, onClose }) {
  async function start({ plan }) {
    await api.post(`/api/municipal-entities/${entity.entity_id}/subscriptions`, { plan_id: Number(plan) });
    await onSaved();
  }

  return (
    <PlanDialog
      title={`Start a subscription for ${entity.entity_name}`} submitLabel="Create invoice" label="Plan" entity={entity}
      plans={plans.filter((plan) => plan.is_active)} onSubmit={start} onClose={onClose}
    >
      <p className="text-sm text-muted">This creates their first invoice. Their dashboard opens when you record the payment.</p>
    </PlanDialog>
  );
}
