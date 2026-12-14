import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import Button from "../../components/Button";
import Card from "../../components/Card";
import PageHeader from "../../components/dashboard/PageHeader";
import StatusBadge from "../../components/dashboard/StatusBadge";
import GymLimitNote from "../../components/staff/GymLimitNote";
import { isOpen } from "../../utils/format";
import { gymUsage } from "../../utils/plans";

const count = (number, noun) => `${number} ${noun}${number === 1 ? "" : "s"}`;

export default function Gyms() {
  const { data } = useOutletContext();
  const navigate = useNavigate();
  const { gyms, maxGyms, requests } = data;
  const usage = gymUsage(gyms, maxGyms);
  // Open gyms first, then by name.
  const sorted = [...gyms].sort((a, b) => b.is_active - a.is_active || a.gym_name.localeCompare(b.gym_name));

  return (
    <div>
      <PageHeader title="Gyms" description={`${usage.text}. Choose one to edit its details and equipment.`}>
        <Button onClick={() => navigate("/staff/gyms/new")} disabled={usage.isFull}>Add gym</Button>
      </PageHeader>
      {usage.isFull && <GymLimitNote maxGyms={maxGyms} />}

      {gyms.length === 0 ? <Card><p className="text-muted">You haven't added a gym yet.</p></Card> : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
          {sorted.map((gym) => {
            const open = requests.filter((request) => request.gym_id === gym.gym_id && isOpen(request)).length;
            return (
              <li key={gym.gym_id}>
                <Link to={`/staff/gyms/${gym.gym_id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-green-50">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-semibold text-primary">{gym.gym_name}</span>
                      {!gym.is_active && <StatusBadge status="Closed" />}
                    </span>
                    <span className="block text-sm text-muted">{gym.address}</span>
                    <span className="mt-1 flex flex-wrap gap-x-4 text-sm">
                      <span>{count(gym.inventory.length, "equipment type")}</span>
                      {open > 0 && <span className="font-medium">{count(open, "open request")}</span>}
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
