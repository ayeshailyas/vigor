import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import FormDialog from "../../components/dashboard/FormDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import StatusBadge from "../../components/dashboard/StatusBadge";
import { api } from "../../services/api";
import { formatDate, isOpen } from "../../utils/format";

function RequestCard({ request, onCancel }) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <h3 className="min-w-0 text-lg font-bold text-primary wrap-anywhere">
          <Link to={`/gyms/${request.gym_id}`} className="hover:underline">{request.gym_name}</Link>
        </h3>
        <StatusBadge status={request.request_status} />
      </div>
      <p className="mt-1 text-sm text-muted">
        {request.equipment_name && `${request.equipment_name} · `}Sent {formatDate(request.submitted_at)}
        {request.resolved_at && ` · Resolved ${formatDate(request.resolved_at)}`}
      </p>
      <p className="mt-3 wrap-anywhere">{request.description}</p>
      {/* A cancelled request's note only says that it was cancelled. */}
      {request.status_notes && request.request_status !== "Cancelled" && (
        <p className="mt-3 rounded-lg bg-background p-3 text-sm wrap-anywhere">
          <span className="font-semibold">Note from the city:</span> {request.status_notes}
        </p>
      )}
      {isOpen(request) && (
        <div className="mt-4 border-t border-border pt-4">
          <RowAction danger onClick={onCancel} aria-label={`Cancel your request about ${request.gym_name}`}>Cancel request</RowAction>
        </div>
      )}
    </Card>
  );
}

export default function Requests() {
  const { data, reload } = useOutletContext();
  const { requests } = data;
  const [cancelling, setCancelling] = useState(null);
  const groups = [
    { title: "Open", items: requests.filter(isOpen), empty: "You have no open requests." },
    { title: "Closed", items: requests.filter((request) => !isOpen(request)) },
  ];

  async function cancelRequest() {
    await api.delete(`/api/maintenance-requests/${cancelling.request_id}`);
    await reload();
  }

  return (
    <>
      <PageHeader title="Maintenance requests" description="Problems you've reported, and what the city is doing about them." />
      {requests.length === 0 ? (
        <Card>
          <p className="text-muted">
            You haven't reported anything. To report broken equipment, open the gym's page and choose "Report an issue".{" "}
            <Link to="/gyms" className="font-semibold text-primary underline">Explore gyms</Link>
          </p>
        </Card>
      ) : groups.map(({ title, items, empty }) => (items.length > 0 || empty) && (
        <section key={title} className="mb-8">
          <h2 className="mb-3 text-xl font-bold">{title} <span className="font-normal text-muted">({items.length})</span></h2>
          {items.length === 0 && <p className="text-muted">{empty}</p>}
          <ul className="grid gap-4">
            {items.map((request) => (
              <li key={request.request_id}><RequestCard request={request} onCancel={() => setCancelling(request)} /></li>
            ))}
          </ul>
        </section>
      ))}

      {cancelling && (
        <FormDialog title="Cancel this request?" submitLabel="Cancel request" danger onSubmit={cancelRequest} onClose={() => setCancelling(null)}>
          <p className="text-sm text-muted">
            The city will stop working on your report about {cancelling.gym_name}. You can't reopen it, but you can send a new one.
          </p>
        </FormDialog>
      )}
    </>
  );
}
