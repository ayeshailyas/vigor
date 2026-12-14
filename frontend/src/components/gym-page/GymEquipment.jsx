import { Wrench } from "lucide-react";
import Card from "../Card";
import LoadingSpinner from "../LoadingSpinner";
import StatusBadge from "../dashboard/StatusBadge";
import { isOpen } from "../../utils/format";

// `equipment` is null while it loads. `requests` marks types with open problems.
export default function GymEquipment({ equipment, requests }) {
  return (
    <Card className="min-w-0">
      <h2 className="text-xl font-bold text-primary">Equipment</h2>
      {equipment === null && <LoadingSpinner />}
      {equipment?.length === 0 && <p className="mt-3 text-muted">Equipment details haven’t been added yet.</p>}
      {equipment?.length > 0 && (
        <ul className="mt-2 grid gap-x-10 sm:grid-cols-2">
          {equipment.map((type) => {
            const open = requests.filter((request) => isOpen(request) && request.equipment_type_id === type.equipment_type_id).length;
            return (
              <li key={type.equipment_type_id} className="flex items-center justify-between gap-3 border-b border-border py-2 text-sm">
                <div className="flex min-w-0 flex-wrap items-center gap-x-2">
                  <span className="font-medium">{type.equipment_name}</span>
                  <span className="text-muted"><span aria-hidden="true">×</span><span className="sr-only">, quantity </span>{type.quantity}</span>
                  {open > 0 && (
                    <span className="flex items-center gap-1 whitespace-nowrap text-xs text-muted">
                      <Wrench className="h-3.5 w-3.5 text-warning" aria-hidden="true" /> {open} open {open === 1 ? "request" : "requests"}
                    </span>
                  )}
                </div>
                <span className="shrink-0"><StatusBadge status={type.condition_status} /></span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
