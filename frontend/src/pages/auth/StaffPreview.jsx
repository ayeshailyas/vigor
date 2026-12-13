import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import { useAuth } from "../../context/auth";
import { mockEquipmentTypes } from "../../data/mockEquipmentTypes";
import { mockGyms } from "../../data/mockGyms";

export default function StaffPreview({ requests, onResolve }) {
  const { user } = useAuth();
  const [filter, setFilter] = useState("All");
  const [notice, setNotice] = useState("");
  const visibleRequests = requests.filter((request) => filter === "All" || request.request_status === filter);

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-16">
      <h1 className="text-3xl font-bold text-primary">Staff preview</h1>
      <p className="mt-2 text-muted">Signed in as {user.first_name} {user.last_name}. These requests are sample data.</p>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Maintenance requests</h2>
          <label className="flex items-center gap-2 text-sm font-medium">
            Status
            <select value={filter} onChange={(event) => setFilter(event.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2">
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Resolved">Resolved</option>
            </select>
          </label>
        </div>
        <p role="status" className={notice ? "mt-3 text-sm text-primary" : "sr-only"}>{notice}</p>
        {visibleRequests.length === 0 && <p className="mt-4 text-muted">No requests match this status.</p>}
        <ul className="mt-3 divide-y divide-border">
          {visibleRequests.map((request) => {
            const gym = mockGyms.find((item) => item.gym_id === request.gym_id);
            const equipment = mockEquipmentTypes.find(
              (type) => type.equipment_type_id === request.equipment_type_id,
            );

            return (
              <li key={request.request_id} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">
                      {gym ? (
                        <Link to={`/gyms/${gym.gym_id}`} className="text-primary underline">
                          {gym.gym_name}
                        </Link>
                      ) : `Gym #${request.gym_id}`}
                    </h3>
                    {gym && <p className="mt-1 text-sm text-muted">{gym.address}</p>}
                  </div>
                  <span className="rounded-full bg-background px-3 py-1 text-sm font-medium text-primary">
                    {request.request_status}
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium">{equipment?.equipment_name ?? "Equipment details unavailable"}</p>
                <p className="mt-1 text-sm">{request.description}</p>
                {request.request_status === "Pending" && (
                  <Button variant="outline" className="mt-3" onClick={() => {
                    onResolve(request.request_id);
                    setNotice(`Request #${request.request_id} marked as resolved.`);
                  }}>
                    Mark as resolved
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    </section>
  );
}
