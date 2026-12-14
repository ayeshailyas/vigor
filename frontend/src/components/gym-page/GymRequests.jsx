import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Button from "../Button";
import Card from "../Card";
import ErrorMessage from "../ErrorMessage";
import LoadingSpinner from "../LoadingSpinner";
import Select from "../dashboard/Select";
import TextArea from "../dashboard/TextArea";
import RequestList from "../requests/RequestList";
import { useAuth } from "../../context/auth";
import { api } from "../../services/api";
import { loginState } from "../../utils/authRedirect";

function RequestForm({ equipment, onSave, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const description = fields.get("description").trim();
    if (!description) {
      setError("Describe the problem.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave({ description, equipment_type_id: Number(fields.get("equipment")) || null });
      onClose();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Report a problem" className="mt-4 grid gap-4 rounded-lg bg-background p-4">
      <Select
        label="What needs fixing?" name="equipment" autoFocus
        options={[
          ...equipment.map((type) => ({ value: String(type.equipment_type_id), label: type.equipment_name })),
          { value: "", label: "Something else at this gym" },
        ]}
      />
      <TextArea label="What's wrong?" name="description" maxLength={1000} />
      <p className="text-sm text-muted">Everyone can see your report and your name.</p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send request"}</Button>
        <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
      </div>
    </form>
  );
}

// `requests` is null while it loads. `onChange` reloads it after a change.
export default function GymRequests({ gym, equipment, requests, error, onChange }) {
  const { user } = useAuth();
  const location = useLocation();
  const [ownIds, setOwnIds] = useState([]);
  const [reporting, setReporting] = useState(false);
  const isMember = user?.role === "Member";
  const userId = user?.user_id;
  // The gym stays listed when its city's subscription ends, but no staff would see a report.
  const paused = gym.takes_reports === 0;
  const canReport = gym.is_active !== 0 && !paused;

  // The public list only has names, so ask which requests are theirs.
  const loadOwn = useCallback((signal) => (
    api.get("/api/users/me/maintenance-requests", { signal }).then(
      (own) => {
        if (!signal?.aborted) setOwnIds(own.map((request) => request.request_id));
      },
      () => {},
    )
  ), []);

  useEffect(() => {
    if (!isMember) return undefined;
    const controller = new AbortController();
    loadOwn(controller.signal);
    return () => {
      controller.abort();
      setOwnIds([]);
    };
  }, [isMember, userId, loadOwn]);

  const reload = () => Promise.all([onChange(), loadOwn()]);

  async function send(request) {
    await api.post(`/api/gyms/${gym.gym_id}/maintenance-requests`, request);
    await reload();
  }

  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-primary">Maintenance</h2>
        {isMember && equipment && !reporting && canReport && (
          <Button variant="outline" onClick={() => setReporting(true)}>Report a problem</Button>
        )}
      </div>

      {paused && (
        <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
          This city isn't taking reports on Vigor right now, so details here may be out of date.
        </p>
      )}
      {!user && canReport && (
        <p className="mt-3 text-sm text-muted">
          <Link to="/login" state={loginState(location)} className="font-semibold text-primary underline">Log in</Link> to report a problem or add an update.
        </p>
      )}
      {user?.role === "Staff" && user.entity_id === gym.entity_id && (
        <p className="mt-3 text-sm text-muted">
          <Link to="/staff/maintenance" className="font-semibold text-primary underline">Answer these in your dashboard</Link>
        </p>
      )}

      {reporting && canReport && <RequestForm equipment={equipment} onSave={send} onClose={() => setReporting(false)} />}
      {error && <div className="mt-4"><ErrorMessage message={`Couldn't load the latest maintenance requests. ${error}`} /></div>}
      {!requests && !error && <LoadingSpinner />}
      {requests && (
        <div className="mt-4">
          <RequestList
            requests={requests} isOwn={(request) => ownIds.includes(request.request_id)}
            canUpdate={() => isMember && canReport} onChange={reload}
          />
        </div>
      )}
    </Card>
  );
}
