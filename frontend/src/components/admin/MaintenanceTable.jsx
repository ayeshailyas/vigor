import { useState } from "react";
import Card from "../Card";
import StatusBadge from "./StatusBadge";
import { mockGyms } from "../../data/mockGyms";
import { ALL_STATUSES, daysSince, equipmentName, formatDate, gymName, isOpen } from "../../utils/adminData";

export default function MaintenanceTable({ requests }) {
  const [status, setStatus] = useState("All");
  const [gymId, setGymId] = useState("All");

  const rows = requests
    .filter((request) => status === "All" || request.request_status === status)
    .filter((request) => gymId === "All" || String(request.gym_id) === gymId)
    // Open reports first, oldest at the top.
    .sort((a, b) => {
      if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1;
      return a.submitted_at.localeCompare(b.submitted_at);
    });

  const selectClass = "rounded-lg border border-border bg-surface px-3 py-2";

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-primary">Maintenance reports</h2>
        <div className="flex flex-wrap gap-3 text-sm">
          <label className="flex items-center gap-2">
            Status
            <select value={status} onChange={(event) => setStatus(event.target.value)} className={selectClass}>
              <option value="All">All statuses</option>
              {ALL_STATUSES.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2">
            Gym
            <select value={gymId} onChange={(event) => setGymId(event.target.value)} className={selectClass}>
              <option value="All">All gyms</option>
              {mockGyms.map((gym) => <option key={gym.gym_id} value={gym.gym_id}>{gym.gym_name}</option>)}
            </select>
          </label>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 text-muted">No reports match these filters.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted">
              <tr>
                <th className="py-2 pr-4 font-medium">Gym</th>
                <th className="py-2 pr-4 font-medium">Equipment</th>
                <th className="py-2 pr-4 font-medium">Issue</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Submitted</th>
                <th className="py-2 font-medium">Days open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((request) => (
                <tr key={request.request_id}>
                  <td className="py-3 pr-4 font-medium">{gymName(request.gym_id)}</td>
                  <td className="py-3 pr-4">{equipmentName(request.equipment_type_id)}</td>
                  <td className="py-3 pr-4">{request.description}</td>
                  <td className="py-3 pr-4"><StatusBadge status={request.request_status} /></td>
                  <td className="whitespace-nowrap py-3 pr-4">{formatDate(request.submitted_at)}</td>
                  <td className="py-3">{isOpen(request) ? daysSince(request.submitted_at) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}