import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Button";
import RowAction from "../dashboard/RowAction";
import StatusBadge from "../dashboard/StatusBadge";
import TextArea from "../dashboard/TextArea";
import { formatDate, isOpen } from "../../utils/format";

function UpdateForm({ onSave, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const note = new FormData(event.currentTarget).get("note").trim();
    if (!note) {
      setError("Write an update first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave(note);
      onClose();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <TextArea
        label="Your update" name="note" maxLength={1000} autoFocus
        placeholder="Has it changed? Is there anything the city should know?"
      />
      <p className="text-sm text-muted">Everyone can see your update and your name.</p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Add update"}</Button>
        <Button variant="outline" onClick={onClose} disabled={busy}>Close</Button>
      </div>
    </form>
  );
}

const roles = { Reporter: " (reporter)", Staff: " (city staff)" };

function History({ request, isOwn }) {
  const reporter = isOwn ? "You" : request.reporter_name;

  function author(update) {
    if (update.author_role === "Reporter") return isOwn ? "You" : `${reporter}${roles.Reporter}`;
    return `${update.author_name}${roles[update.author_role] ?? ""}`;
  }

  return (
    <ol aria-label="History" className="grid min-w-0 content-start gap-3 border-l-2 border-border pl-4 text-sm">
      <li>
        <p className="font-medium">Reported</p>
        <p className="text-xs text-muted">
          {reporter} · {formatDate(request.submitted_at)}
        </p>
      </li>
      {request.updates.map((update) => (
        <li key={update.update_id}>
          <p className="font-medium">
            {update.previous_status === update.new_status
              ? "Update"
              : <>Changed to <StatusBadge status={update.new_status} /></>}
          </p>
          {/* A cancellation's note only says that it was cancelled. */}
          {update.status_notes && update.new_status !== "Cancelled" && <p className="mt-0.5 wrap-anywhere">{update.status_notes}</p>}
          <p className="text-xs text-muted">{author(update)} · {formatDate(update.created_at)}</p>
        </li>
      ))}
    </ol>
  );
}

// One maintenance request with its history, which sits beside it on wide screens. While
// it's open, members can add updates and whoever reported it can cancel it.
// `showGym` names the gym, for lists of requests from different gyms.
export default function RequestCard({ request, isOwn, canUpdate, showGym, onUpdate, onCancel }) {
  const [updating, setUpdating] = useState(false);
  const equipment = request.equipment_name ?? "Something else at this gym";
  const highlight = isOwn && !showGym;

  return (
    <div className={`grid gap-4 rounded-lg border border-border p-4 md:grid-cols-2 md:gap-x-8 ${showGym ? "bg-surface" : highlight ? "bg-green-50" : "bg-background"}`}>
      <div className="min-w-0">
        {highlight && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">Your request</p>}
        <div className="flex items-start justify-between gap-3 md:justify-start">
          <h3 className="min-w-0 font-semibold wrap-anywhere">
            {showGym ? <Link to={`/gyms/${request.gym_id}`} className="text-primary hover:underline">{request.gym_name}</Link> : equipment}
          </h3>
          <StatusBadge status={request.request_status} />
        </div>
        {showGym && <p className="mt-0.5 text-sm text-muted">{equipment}</p>}
        <p className="mt-1 text-sm wrap-anywhere">{request.description}</p>
      </div>

      <History request={request} isOwn={isOwn} />

      {isOpen(request) && (canUpdate || isOwn) && (
        <div className="border-t border-border pt-3 md:col-span-2">
          {updating ? (
            <UpdateForm onSave={onUpdate} onClose={() => setUpdating(false)} />
          ) : (
            <div className="flex gap-6">
              {canUpdate && <RowAction onClick={() => setUpdating(true)}>Add an update</RowAction>}
              {isOwn && <RowAction danger onClick={onCancel}>Cancel request</RowAction>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
