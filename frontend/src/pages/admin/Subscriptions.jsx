import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import FormDialog from "../../components/dashboard/FormDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import Select from "../../components/dashboard/Select";
import StatusBadge from "../../components/dashboard/StatusBadge";
import Table from "../../components/dashboard/Table";
import { api } from "../../services/api";
import { formatDate, formatMoney, isoDate } from "../../utils/format";

const STATUSES = ["Pending", "Active", "Suspended", "Expired", "Cancelled"];

const actions = [
  {
    label: "Activate",
    from: ["Pending"],
    status: "Active",
    text: "It becomes active right away, even if no payment has been recorded.",
  },
  {
    label: "Suspend",
    from: ["Active"],
    status: "Suspended",
    text: "The subscription is marked suspended until you resume it.",
  },
  { label: "Resume", from: ["Suspended"], status: "Active", text: "The subscription becomes active again." },
  {
    label: "Cancel",
    from: ["Pending", "Active", "Suspended"],
    danger: true,
    text: "The subscription ends today. To come back later, they'll need a new one.",
  },
];

function NewSubscriptionDialog({ entities, plans, entityId, onCreated, onClose }) {
  const [selected, setSelected] = useState(String(entityId ?? entities[0].entity_id));
  const current = entities.find((entity) => String(entity.entity_id) === selected)?.current;

  async function create({ plan, start_date }) {
    await api.post(`/api/municipal-entities/${selected}/subscriptions`, { plan_id: Number(plan), start_date });
    await onCreated();
  }

  return (
    <FormDialog title="New subscription" submitLabel="Create subscription" onSubmit={create} onClose={onClose}>
      <Select
        label="Municipality" value={selected} onChange={(event) => setSelected(event.target.value)}
        options={entities.map((entity) => ({ value: String(entity.entity_id), label: entity.entity_name }))}
      />
      <Select
        label="Plan" name="plan"
        options={plans.map((plan) => ({
          value: String(plan.plan_id),
          label: `${plan.plan_name} · ${formatMoney(plan.monthly_price)}/month`,
        }))}
      />
      <Input label="Start date" name="start_date" type="date" defaultValue={isoDate()} required />
      <p className="text-sm text-muted">
        {current
          ? `They already have a subscription (${current.plan_name}, ${current.subscription_status.toLowerCase()}). Only one can be active, so cancel the old one before activating this one.`
          : "It starts as Pending. Activate it yourself, or add a charge on the Payments page and mark it paid."}
      </p>
    </FormDialog>
  );
}

export default function Subscriptions() {
  const { data, reload } = useOutletContext();
  const { entities, plans, subscriptions } = data;
  const [status, setStatus] = useState("All");
  // null, {} for a blank form, or { entityId } to preselect a municipality.
  const [creating, setCreating] = useState(null);
  const [pending, setPending] = useState(null);

  const activePlans = plans.filter((plan) => plan.is_active);
  const unsubscribed = entities.filter((entity) => !entity.current);
  const rows = subscriptions
    .filter((item) => status === "All" || item.subscription_status === status)
    .sort((a, b) => STATUSES.indexOf(a.subscription_status) - STATUSES.indexOf(b.subscription_status)
      || b.start_date.localeCompare(a.start_date));

  async function applyAction() {
    const path = `/api/subscriptions/${pending.subscription.subscription_id}`;
    // Cancelling has its own endpoint, which also sets the end date.
    if (pending.action.status) await api.patch(`${path}/status`, { subscription_status: pending.action.status });
    else await api.delete(path);
    await reload();
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Subscriptions" description="What each municipality is paying for.">
        <Button onClick={() => setCreating({})} disabled={!entities.length || !activePlans.length}>New subscription</Button>
      </PageHeader>

      <Card>
        <Select
          inline label="Status" value={status} onChange={(event) => setStatus(event.target.value)}
          options={[{ value: "All", label: "All statuses" }, ...STATUSES]}
        />
        <Table
          headers={["Municipality", "Plan", "Price", "Status", "Started", "Ends", "Actions"]}
          empty="No subscriptions match this status."
        >
          {rows.map((item) => (
            <tr key={item.subscription_id}>
              <td className="font-medium">{item.entity_name}</td>
              <td>{item.plan_name}</td>
              <td className="whitespace-nowrap">{formatMoney(item.monthly_price)}/mo</td>
              <td><StatusBadge status={item.subscription_status} /></td>
              <td className="whitespace-nowrap">{formatDate(item.start_date)}</td>
              <td className="whitespace-nowrap">{formatDate(item.end_date)}</td>
              <td>
                <div className="flex gap-4">
                  {actions.filter((action) => action.from.includes(item.subscription_status)).map((action) => (
                    <RowAction key={action.label} danger={action.danger} onClick={() => setPending({ action, subscription: item })}>
                      {action.label}
                    </RowAction>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      {unsubscribed.length > 0 && (
        <Card>
          <h2 className="text-xl font-bold text-primary">Without a subscription</h2>
          <ul className="mt-2 divide-y divide-border text-sm">
            {unsubscribed.map((entity) => (
              <li key={entity.entity_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{entity.entity_name}</p>
                  <p className="text-xs text-muted">
                    {entity.subscriptions.length > 0 ? "Previously subscribed" : "Never subscribed"}
                    {entity.contact_email && ` · ${entity.contact_email}`}
                  </p>
                </div>
                <RowAction disabled={!activePlans.length} onClick={() => setCreating({ entityId: entity.entity_id })}>
                  Add subscription
                </RowAction>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {creating && (
        <NewSubscriptionDialog
          entities={entities} plans={activePlans} entityId={creating.entityId}
          onCreated={reload} onClose={() => setCreating(null)}
        />
      )}
      {pending && (
        <FormDialog
          title={`${pending.action.label} subscription for ${pending.subscription.entity_name}?`}
          submitLabel={`${pending.action.label} subscription`}
          danger={pending.action.danger} onSubmit={applyAction} onClose={() => setPending(null)}
        >
          <p className="text-sm text-muted">{pending.action.text}</p>
        </FormDialog>
      )}
    </div>
  );
}
