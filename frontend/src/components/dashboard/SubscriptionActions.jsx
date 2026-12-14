import { useState } from "react";
import {
  CancelSubscriptionDialog, ChangePlanDialog, RecordPaymentDialog, ResumeSubscriptionDialog, StartSubscriptionDialog,
} from "./BillingDialogs";
import RowAction from "./RowAction";
import { canStart, nextInvoice, shownSubscription } from "../../utils/billing";

// What an admin can do to a city's subscription today.
export default function SubscriptionActions({ entity, payments, plans, reload }) {
  // The open dialog: its component, and what to pass it.
  const [dialog, setDialog] = useState(null);
  const subscription = shownSubscription(entity);
  const invoice = nextInvoice(subscription, payments);

  const action = (label, Dialog, props, danger = false) => (
    <RowAction danger={danger} aria-label={`${label} for ${entity.entity_name}`} onClick={() => setDialog({ Dialog, props })}>{label}</RowAction>
  );

  function renderActions() {
    if (canStart(entity, payments)) return action("Start subscription", StartSubscriptionDialog, { entity, plans });
    if (subscription.subscription_status === "Cancelled") return action("Undo cancelling", ResumeSubscriptionDialog, { subscription });
    return (
      <>
        {invoice && action("Record payment", RecordPaymentDialog, { subscription, invoice })}
        {action("Change plan", ChangePlanDialog, { entity, plans })}
        {action("Cancel", CancelSubscriptionDialog, { subscription }, true)}
      </>
    );
  }

  return (
    <>
      {renderActions()}
      {dialog && <dialog.Dialog {...dialog.props} onSaved={reload} onClose={() => setDialog(null)} />}
    </>
  );
}
