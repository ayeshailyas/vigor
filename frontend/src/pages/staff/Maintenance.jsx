import { useState } from "react";
import { useLocation, useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import PageHeader from "../../components/dashboard/PageHeader";
import Select from "../../components/dashboard/Select";
import StatusBadge from "../../components/dashboard/StatusBadge";
import RequestInsights from "../../components/staff/RequestInsights";
import StaffRequestCard from "../../components/staff/StaffRequestCard";
import { api } from "../../services/api";

const open = [
  { status: "Pending", id: "pending", title: "Pending", empty: "Nothing is waiting to be picked up." },
  { status: "In Progress", id: "in-progress", title: "In progress", empty: "Nothing is being worked on." },
];
const closed = ["Resolved", "Rejected", "Cancelled"];
const views = [{ id: "requests", label: "Requests" }, { id: "insights", label: "Insights" }];

const oldestFirst = (a, b) => a.submitted_at.localeCompare(b.submitted_at);

export default function Maintenance() {
  const { data, reload } = useOutletContext();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [saved, setSaved] = useState("");
  const view = params.get("view") === "insights" ? "insights" : "requests";
  const gymId = params.get("gym") ?? "";

  const requests = data.requests.filter((request) => !gymId || String(request.gym_id) === gymId);
  const withStatus = (status) => requests.filter((request) => request.request_status === status).sort(oldestFirst);

  function setParam(name, value) {
    // `params` can lag behind quick changes, so start from the address bar.
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }

  async function save(request, update) {
    await api.patch(`/api/maintenance-requests/${request.request_id}/status`, update);
    await reload();
    setSaved(`Saved. ${request.gym_name} request is ${update.request_status}.`);
    // It may have moved to another group, so follow it there.
    navigate({ search: params.toString(), hash: `#request-${request.request_id}` }, { replace: true });
  }

  const list = (items) => (
    <ul className="mt-3 grid gap-4">
      {items.map((request) => (
        <li key={request.request_id} className="min-w-0">
          <StaffRequestCard
            request={request} highlighted={hash === `#request-${request.request_id}`}
            onSave={(update) => save(request, update)}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <div>
      <PageHeader title="Maintenance" description="Problems people reported at your gyms." />
      <p role="status" className="sr-only">{saved}</p>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="View" className="flex rounded-lg border border-border bg-surface p-1">
          {views.map(({ id, label }) => (
            <button
              key={id} type="button" aria-pressed={view === id} onClick={() => setParam("view", id === "insights" ? id : "")}
              className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${view === id ? "bg-primary text-white" : "text-muted hover:text-primary"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <Select
          inline label="Gym" value={gymId} onChange={(event) => setParam("gym", event.target.value)}
          options={[{ value: "", label: "All gyms" }, ...data.gyms.map((gym) => ({ value: String(gym.gym_id), label: gym.gym_name }))]}
        />
      </div>

      {view === "insights" ? <RequestInsights requests={requests} oneGym={Boolean(gymId)} /> : (
        <>
          {open.map(({ status, id, title, empty }) => {
            const items = withStatus(status);
            return (
              <section key={status} id={id} aria-label={title} className="mb-8 scroll-mt-20 lg:scroll-mt-6">
                <h2 className="text-xl font-bold text-primary">{title} ({items.length})</h2>
                {items.length > 0 ? list(items) : <p className="mt-2 text-muted">{empty}</p>}
              </section>
            );
          })}
          {closed.map((status) => {
            const items = withStatus(status).reverse();
            if (items.length === 0) return null;
            return (
              <details
                key={status} className="border-t border-border py-4"
                open={items.some((request) => hash === `#request-${request.request_id}`) || undefined}
              >
                <summary className="cursor-pointer font-semibold"><StatusBadge status={status} /> ({items.length})</summary>
                {list(items)}
              </details>
            );
          })}
        </>
      )}
    </div>
  );
}
