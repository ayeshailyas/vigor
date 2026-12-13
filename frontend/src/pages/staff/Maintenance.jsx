import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import LoadingSpinner from "../../components/LoadingSpinner";
import FormDialog from "../../components/dashboard/FormDialog";
import MaintenanceTable from "../../components/dashboard/MaintenanceTable";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import Select from "../../components/dashboard/Select";
import TextArea from "../../components/dashboard/TextArea";
import { api } from "../../services/api";
import { formatDate } from "../../utils/format";

// Employees can set any status except Cancelled, which belongs to the member who reported it.
const STAFF_STATUSES = ["Pending", "In Progress", "Resolved", "Rejected"];

function UpdateDialog({ request, onSaved, onClose }) {
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    const path = `/api/maintenance-requests/${request.request_id}`;
    // Saving replaces the notes, so the form needs the existing ones first.
    Promise.all([api.get(path), api.get(`${path}/history`)])
      .then(([full, history]) => current && setDetails({ ...full, history }))
      .catch(() => current && setError("Couldn't load this report. Close it and try again."));
    return () => {
      current = false;
    };
  }, [request.request_id]);

  async function save({ request_status, status_notes }) {
    await api.patch(`/api/maintenance-requests/${request.request_id}/status`, {
      request_status,
      status_notes: status_notes || null,
    });
    await onSaved();
  }

  return (
    <FormDialog title={request.gym_name} submitLabel="Save update" submitDisabled={!details} onSubmit={save} onClose={onClose}>
      <div className="rounded-lg bg-background p-4 text-sm">
        <p className="font-medium">{request.equipment_name}</p>
        <p className="mt-1">{request.description}</p>
        <p className="mt-2 text-xs text-muted">Reported {formatDate(request.submitted_at)}{details && ` by ${details.reporter_name}`}</p>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {!details && !error && <LoadingSpinner />}
      {details && (
        <>
          <Select label="Status" name="request_status" defaultValue={details.request_status} options={STAFF_STATUSES} />
          <TextArea label="Notes (shown on the gym's page with your name)" name="status_notes" defaultValue={details.status_notes ?? ""} placeholder="What was done, or what happens next?" />
          {details.history.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold">History</h3>
              <ol className="mt-2 grid gap-2 border-l-2 border-border pl-4 text-sm">
                {details.history.map((update) => (
                  <li key={update.update_id}>
                    <p>
                      {update.previous_status === update.new_status ? "Update" : update.new_status}
                      <span className="text-xs text-muted"> · {update.first_name} {update.last_name}, {formatDate(update.created_at)}</span>
                    </p>
                    {update.status_notes && <p className="text-muted">{update.status_notes}</p>}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}
    </FormDialog>
  );
}

export default function Maintenance() {
  const { data, reload } = useOutletContext();
  const [selected, setSelected] = useState(null);

  return (
    <div>
      <PageHeader title="Maintenance" description="Problems people reported at your gyms." />
      <MaintenanceTable
        requests={data.requests} groupBy="gym_name" groupLabel="Gym"
        renderAction={(request) => (request.request_status === "Cancelled" ? "—" : (
          <RowAction onClick={() => setSelected(request)}>Update</RowAction>
        ))}
      />
      {selected && <UpdateDialog request={selected} onSaved={reload} onClose={() => setSelected(null)} />}
    </div>
  );
}
