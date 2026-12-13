import { useState } from "react";
import FormDialog from "../dashboard/FormDialog";
import StatusBadge from "../dashboard/StatusBadge";
import RequestCard from "./RequestCard";
import { api } from "../../services/api";
import { isOpen } from "../../utils/format";

// Maintenance requests with the open ones on top and the rest in drop-downs. Used on
// gym pages and, with `showGym`, on the member's own requests page.
// `isOwn` and `canUpdate` take a request. `onChange` reloads the list after a change.
export default function RequestList({ requests, isOwn, canUpdate, showGym = false, onChange }) {
  const [cancelling, setCancelling] = useState(null);
  const Heading = showGym ? "h2" : "h3";
  const open = requests.filter(isOpen);
  const closedGroups = ["Resolved", "Cancelled", "Rejected"]
    .map((status) => ({ status, items: requests.filter((request) => request.request_status === status) }))
    .filter(({ items }) => items.length > 0);

  async function addUpdate(request, note) {
    await api.post(`/api/maintenance-requests/${request.request_id}/updates`, { note });
    await onChange();
  }

  async function cancelRequest() {
    await api.delete(`/api/maintenance-requests/${cancelling.request_id}`);
    await onChange();
  }

  const list = (items) => (
    <ul className="mt-3 grid gap-4">
      {items.map((request) => (
        <li key={request.request_id} className="min-w-0">
          <RequestCard
            request={request} isOwn={isOwn(request)} canUpdate={canUpdate(request)} showGym={showGym}
            onUpdate={(note) => addUpdate(request, note)} onCancel={() => setCancelling(request)}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <Heading className="font-semibold">Open ({open.length})</Heading>
      {open.length > 0 ? list(open) : <p className="mt-2 text-sm text-muted">No open requests.</p>}
      {closedGroups.map(({ status, items }) => (
        <details key={status} className="mt-4 border-t border-border pt-4">
          <summary className="cursor-pointer font-semibold"><StatusBadge status={status} /> ({items.length})</summary>
          {list(items)}
        </details>
      ))}

      {cancelling && (
        <FormDialog title="Cancel this request?" submitLabel="Cancel request" danger onSubmit={cancelRequest} onClose={() => setCancelling(null)}>
          <p className="text-sm text-muted">The city will stop working on it. You can't reopen it, but you can send a new one.</p>
        </FormDialog>
      )}
    </>
  );
}
