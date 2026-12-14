import { useState } from "react";
import { Link } from "react-router-dom";
import { RecordPaymentDialog } from "./BillingDialogs";
import ListSection from "./ListSection";
import RowAction from "./RowAction";
import StatusBadge from "./StatusBadge";
import { attentionItems } from "../../utils/attention";

const linkStyle = "font-semibold text-primary underline-offset-4 hover:underline";

// What an admin has to act on, with the action on each row where there is one.
export default function NeedsAttention({ data, reload }) {
  // The item whose payment is being recorded.
  const [paying, setPaying] = useState(null);

  return (
    <>
      <ListSection title="Needs attention" empty="Nothing right now.">
        {attentionItems(data).map((item) => {
          const { id, status, page, entity, name, text, invoice } = item;
          return (
            <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm sm:flex-nowrap">
              <span className="w-full sm:w-24 sm:shrink-0"><StatusBadge status={status} /></span>
              <p className="w-full min-w-0 wrap-anywhere sm:w-auto sm:flex-1">
                {entity
                  ? <Link to={`/admin/municipalities/${entity.entity_id}`} className={linkStyle}>{name}</Link>
                  : <span className="font-semibold">{name}</span>}{" "}
                {text}
              </p>
              {invoice ? (
                <RowAction onClick={() => setPaying(item)} aria-label={`Record payment for ${name}`}>Record payment</RowAction>
              ) : (
                <Link to={entity ? `${page}?city=${entity.entity_id}` : page} className={`whitespace-nowrap py-1 ${linkStyle}`}>
                  {entity ? "Open billing" : "Review request"}<span className="sr-only"> for {name}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ListSection>
      {paying && (
        <RecordPaymentDialog subscription={paying.entity.current} invoice={paying.invoice} onSaved={reload} onClose={() => setPaying(null)} />
      )}
    </>
  );
}
