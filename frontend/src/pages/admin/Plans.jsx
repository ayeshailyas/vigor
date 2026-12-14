import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import FormDialog from "../../components/dashboard/FormDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import TextArea from "../../components/dashboard/TextArea";
import { api } from "../../services/api";
import { formatMoney } from "../../utils/format";
import { gymLimit } from "../../utils/plans";

export default function Plans() {
  const { data, reload } = useOutletContext();
  const { plans, subscriptions } = data;
  const onWebsite = plans.filter((plan) => plan.is_active);
  const retired = plans.filter((plan) => !plan.is_active);
  // null, {} for a new plan, or the plan being edited.
  const [editing, setEditing] = useState(null);
  const [toggling, setToggling] = useState(null);

  async function savePlan({ plan_name, monthly_price, max_gyms, description }) {
    const body = {
      plan_name,
      monthly_price: Number(monthly_price),
      max_gyms: max_gyms ? Number(max_gyms) : null,
      description: description || null,
    };
    if (editing.plan_id) await api.put(`/api/subscription-plans/${editing.plan_id}`, body);
    else await api.post("/api/subscription-plans", body);
    await reload();
  }

  async function toggleActive() {
    await api.put(`/api/subscription-plans/${toggling.plan_id}`, { is_active: !toggling.is_active });
    await reload();
  }

  function renderPlan(plan) {
    const count = subscriptions.filter(
      (item) => item.plan_name === plan.plan_name && item.subscription_status === "Active",
    ).length;
    return (
      <Card key={plan.plan_id} className="flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-bold text-primary">{plan.plan_name}</h2>
          {!plan.is_active && (
            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700">Retired</span>
          )}
        </div>
        <p className="mt-2">
          <span className="text-3xl font-bold">{formatMoney(plan.monthly_price)}</span>
          <span className="text-sm text-muted"> / month</span>
        </p>
        <p className="mt-2 text-sm font-medium">{gymLimit(plan.max_gyms)}</p>
        <p className="mt-2 flex-1 text-sm text-muted">{plan.description}</p>
        <div className="mt-4 flex items-center gap-4 border-t border-border pt-4">
          <span className="flex-1 text-sm">{count} active {count === 1 ? "subscriber" : "subscribers"}</span>
          <RowAction onClick={() => setEditing(plan)}>Edit</RowAction>
          <RowAction danger={Boolean(plan.is_active)} onClick={() => setToggling(plan)}>
            {plan.is_active ? "Retire" : "Bring back"}
          </RowAction>
        </div>
      </Card>
    );
  }

  return (
    <div>
      <PageHeader title="Plans" description="These are the plans cities see on the For Cities page. Changes show up there right away.">
        <Button onClick={() => setEditing({})}>New plan</Button>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{onWebsite.map(renderPlan)}</div>
      {onWebsite.length === 0 && <p className="text-muted">No plans are on the website right now.</p>}

      {retired.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-bold text-primary">Retired</h2>
          <p className="mb-4 mt-1 text-muted">Not shown on the website.</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{retired.map(renderPlan)}</div>
        </>
      )}

      {editing && (
        <FormDialog
          title={editing.plan_id ? `Edit ${editing.plan_name}` : "New plan"}
          submitLabel={editing.plan_id ? "Save changes" : "Create plan"}
          onSubmit={savePlan} onClose={() => setEditing(null)}
        >
          <Input label="Name" name="plan_name" defaultValue={editing.plan_name} maxLength={100} required />
          <Input
            label="Monthly price (USD)" name="monthly_price" type="number" min="0" step="0.01"
            defaultValue={editing.monthly_price} required
          />
          <div className="grid gap-2">
            <Input
              label="Max gyms" name="max_gyms" type="number" min="1" step="1"
              defaultValue={editing.max_gyms ?? ""} aria-describedby="max-gyms-help"
            />
            <p id="max-gyms-help" className="text-sm text-muted">The most gyms a city can have open on this plan. Leave it blank for no limit.</p>
          </div>
          <TextArea label="Description" name="description" defaultValue={editing.description ?? ""} />
          {editing.plan_id && (
            <p className="text-sm text-muted">A new price only applies to new subscriptions. A new gym limit applies to everyone on the plan, but gyms that are already open stay open.</p>
          )}
        </FormDialog>
      )}
      {toggling && (
        <FormDialog
          title={`${toggling.is_active ? "Retire" : "Bring back"} ${toggling.plan_name}?`}
          submitLabel={toggling.is_active ? "Retire plan" : "Bring back plan"}
          danger={Boolean(toggling.is_active)} onSubmit={toggleActive} onClose={() => setToggling(null)}
        >
          <p className="text-sm text-muted">
            {toggling.is_active
              ? "It comes off the website and no one new can subscribe. Current subscribers aren't affected."
              : "It goes back on the website, and cities can request it again."}
          </p>
        </FormDialog>
      )}
    </div>
  );
}
