import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import { mockEquipmentTypes } from "../../data/mockEquipmentTypes";
import { mockGyms } from "../../data/mockGyms";
import { mockUsers } from "../../data/mockUsers";

export default function RolePreview({ requests, onResolve }) {
  const { role } = useParams();
  const user = mockUsers.find((account) => account.role.toLowerCase() === role);
  const [filter, setFilter] = useState("All");
  const [notice, setNotice] = useState("");
  const visibleRequests = requests.filter((request) => filter === "All" || request.request_status === filter);

  if (!user) return <Navigate to="/login" replace />;

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-16">
      <Link to="/login" className="text-sm font-semibold text-primary underline">Back to login</Link>
      <h1 className="mt-4 text-3xl font-bold text-primary">{user.role} preview</h1>
      <p className="mt-2 text-muted">Sample account for {user.first_name} {user.last_name}</p>

      {user.role === "Member" && (
        <Link to="/gyms" className="mt-6 inline-block rounded-lg bg-primary px-5 py-2.5 font-medium text-white hover:bg-primary-hover">
          Explore gyms
        </Link>
      )}

      {user.role === "Staff" && (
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
      )}

      {user.role === "Admin" && (
        <Link to="/admin" className="mt-6 inline-block rounded-lg bg-primary px-5 py-2.5 font-medium text-white hover:bg-primary-hover">
          Open admin dashboard
        </Link>
      )}
    </section>
  );
}
