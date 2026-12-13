import { useState } from "react";
import Card from "../Card";
import Select from "./Select";
import StatusBadge from "./StatusBadge";
import Table from "./Table";
import { daysSince, formatDate, isOpen, REQUEST_STATUSES } from "../../utils/format";

// groupBy picks the second filter: "entity_name" for admins, "gym_name" for employees.
export default function MaintenanceTable({ requests, groupBy, groupLabel, renderAction }) {
  const [status, setStatus] = useState("All");
  const [group, setGroup] = useState("All");
  const groups = [...new Set(requests.map((request) => request[groupBy]))].sort();

  const rows = requests
    .filter((request) => status === "All" || (status === "Open" ? isOpen(request) : request.request_status === status))
    .filter((request) => group === "All" || request[groupBy] === group)
    // Open reports first, oldest at the top.
    .sort((a, b) => {
      if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1;
      return a.submitted_at.localeCompare(b.submitted_at);
    });

  return (
    <Card>
      <div className="flex flex-wrap gap-4">
        <Select
          inline label="Status" value={status} onChange={(event) => setStatus(event.target.value)}
          options={[{ value: "All", label: "All statuses" }, { value: "Open", label: "All open" }, ...REQUEST_STATUSES]}
        />
        <Select
          inline label={groupLabel} value={group} onChange={(event) => setGroup(event.target.value)}
          options={["All", ...groups]}
        />
      </div>

      <Table
        headers={["Gym", "Issue", "Status", "Submitted", "Days open", ...(renderAction ? ["Action"] : [])]}
        empty="No reports match these filters."
      >
        {rows.map((request) => (
          <tr key={request.request_id}>
            <td>
              <p className="font-medium">{request.gym_name}</p>
              {request.entity_name && <p className="text-xs text-muted">{request.entity_name}</p>}
            </td>
            <td className="min-w-56">
              <p className="text-xs font-medium text-muted">{request.equipment_name}</p>
              <p>{request.description}</p>
            </td>
            <td><StatusBadge status={request.request_status} /></td>
            <td className="whitespace-nowrap">{formatDate(request.submitted_at)}</td>
            <td>{isOpen(request) ? daysSince(request.submitted_at) : "—"}</td>
            {renderAction && <td>{renderAction(request)}</td>}
          </tr>
        ))}
      </Table>
    </Card>
  );
}
