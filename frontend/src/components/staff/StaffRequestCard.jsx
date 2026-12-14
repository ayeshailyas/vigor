import { useState } from "react";
import { Link } from "react-router-dom";
import InlineForm from "../dashboard/InlineForm";
import StatusBadge from "../dashboard/StatusBadge";
import TextArea from "../dashboard/TextArea";
import RequestHistory from "../requests/RequestHistory";
import Button from "../Button";
import { daysAgo, equipmentName, isOpen } from "../../utils/format";

// Staff can set any status except Cancelled, which belongs to the member who reported it.
const choices = [
  { status: "Pending", text: "Nobody has started" },
  { status: "In Progress", text: "Someone is on it" },
  { status: "Resolved", text: "It's fixed" },
  { status: "Rejected", text: "Won't be done" },
];

function UpdateForm({ request, onSave, onClose }) {
  const [status, setStatus] = useState(request.request_status);

  async function save({ note }) {
    if (!note && status === request.request_status) {
      throw Object.assign(new Error("Change the status or write an update first."), { isInvalid: true });
    }
    await onSave({ request_status: status, status_notes: note || null });
    onClose();
  }

  return (
    <InlineForm label={`Update ${equipmentName(request)}`} submitLabel="Save update" onSubmit={save} onCancel={onClose}>
      <fieldset>
        <legend className="text-sm font-medium">Status</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {choices.map((choice) => (
            <label
              key={choice.status}
              className="cursor-pointer rounded-lg border border-border bg-surface p-3 text-sm has-checked:border-primary has-checked:bg-green-50 has-focus-visible:ring-2 has-focus-visible:ring-primary"
            >
              <input
                type="radio" name="status" value={choice.status} checked={status === choice.status}
                onChange={() => setStatus(choice.status)} autoFocus={choice.status === request.request_status} className="sr-only"
              />
              <span className="block font-semibold">{choice.status}</span>
              <span className="block text-xs text-muted">{choice.text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextArea label="Update (optional if you change the status)" name="note" maxLength={1000} placeholder="What was done, or what happens next?" />
      <p className="text-sm text-muted">Everyone can see this on the gym's page, with your name and municipality.</p>
    </InlineForm>
  );
}

// One request with its history, and a form to answer it. `highlighted` marks the one
// a link pointed to, or the one that was just updated.
export default function StaffRequestCard({ request, highlighted, onSave }) {
  const [updating, setUpdating] = useState(false);

  return (
    <article
      id={`request-${request.request_id}`}
      className={`grid scroll-mt-20 gap-4 rounded-lg border bg-surface p-4 md:grid-cols-2 md:gap-x-8 lg:scroll-mt-6 ${highlighted ? "border-primary ring-2 ring-primary/20" : "border-border"}`}
    >
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3 md:justify-start">
          <h3 className="min-w-0 font-semibold wrap-anywhere">{equipmentName(request)}</h3>
          <StatusBadge status={request.request_status} />
        </div>
        <p className="mt-0.5 text-sm text-muted">
          <Link to={`/staff/gyms/${request.gym_id}`} className="text-primary hover:underline">{request.gym_name}</Link>
          {isOpen(request) && ` · reported ${daysAgo(request.submitted_at)}`}
        </p>
        <p className="mt-2 text-sm wrap-anywhere">{request.description}</p>
      </div>

      <RequestHistory request={request} />

      {request.request_status !== "Cancelled" && (
        <div className="border-t border-border pt-4 md:col-span-2">
          {updating
            ? <UpdateForm request={request} onSave={onSave} onClose={() => setUpdating(false)} />
            : <Button variant="outline" onClick={() => setUpdating(true)}>Update<span className="sr-only"> {equipmentName(request)} at {request.gym_name}</span></Button>}
        </div>
      )}
    </article>
  );
}
