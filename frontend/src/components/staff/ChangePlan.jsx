import { useState } from "react";
import InlineForm from "../dashboard/InlineForm";
import { api } from "../../services/api";
import { formatMoney } from "../../utils/format";
import { gymLimit } from "../../utils/plans";

// Lets a manager move their city to another plan. The new gym limit applies today, and the
// new price from the next payment.
export default function ChangePlan({ entity, current, plans, gyms, onSaved, onCancel }) {
  const [chosen, setChosen] = useState(null);
  const openGyms = gyms.filter((gym) => gym.is_active).length;

  async function save() {
    await api.put(`/api/municipal-entities/${entity.entity_id}/subscription`, { plan_id: chosen.plan_id });
    await onSaved(chosen);
  }

  return (
    <InlineForm
      label="Change plan" submitLabel={chosen ? `Change to ${chosen.plan_name}` : "Choose a plan"} submitDisabled={!chosen}
      onSubmit={save} onCancel={onCancel} className="mt-6 border-t border-border pt-6"
    >
      <fieldset className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <legend className="mb-3 font-semibold">Choose a plan</legend>
        {plans.filter((plan) => plan.is_active).map((plan) => {
          const isCurrent = plan.plan_name === current.plan_name;
          const extra = plan.max_gyms ? openGyms - plan.max_gyms : 0;
          return (
            <label
              key={plan.plan_id}
              className="flex cursor-pointer flex-col rounded-lg border border-border p-4 text-sm has-checked:border-primary has-checked:bg-green-50 has-disabled:cursor-not-allowed has-disabled:bg-background has-focus-visible:ring-2 has-focus-visible:ring-primary"
            >
              <input
                type="radio" name="plan" value={plan.plan_id} disabled={isCurrent || extra > 0}
                checked={chosen?.plan_id === plan.plan_id} onChange={() => setChosen(plan)} className="sr-only"
              />
              <span className="font-semibold text-primary">{plan.plan_name}</span>
              <span className="mt-1"><span className="text-xl font-bold">{formatMoney(plan.monthly_price)}</span> / month</span>
              <span className="mt-1 font-medium">{gymLimit(plan.max_gyms)}</span>
              {isCurrent && <span className="mt-2 font-semibold">Your plan now</span>}
              {!isCurrent && extra > 0 && <span className="mt-2 text-danger">Close {extra} {extra === 1 ? "gym" : "gyms"} to switch to this</span>}
              {plan.description && <span className="mt-2 text-muted">{plan.description}</span>}
            </label>
          );
        })}
      </fieldset>
      {chosen && (
        <p role="status" className="text-sm">
          The new gym limit applies today. Your next payment will be {formatMoney(chosen.monthly_price)} instead of {formatMoney(current.monthly_price)}.
        </p>
      )}
    </InlineForm>
  );
}
