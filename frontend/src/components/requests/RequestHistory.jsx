import StatusBadge from "../dashboard/StatusBadge";
import { formatDate } from "../../utils/format";

// When a request was reported, then each status change and update, oldest first.
export default function RequestHistory({ request, isOwn = false }) {
  const reporter = isOwn ? "You" : request.reporter_name;

  function author(update) {
    if (update.author_role === "Reporter") return isOwn ? "You" : `${reporter} (reporter)`;
    return update.author_entity ? `${update.author_name} (${update.author_entity})` : update.author_name;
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
