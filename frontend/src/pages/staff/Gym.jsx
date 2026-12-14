import { useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import GymForm from "../../components/dashboard/GymForm";
import GymStatusDialog from "../../components/dashboard/GymStatusDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import StatusBadge from "../../components/dashboard/StatusBadge";
import BackToGyms from "../../components/staff/BackToGyms";
import EquipmentEditor from "../../components/staff/EquipmentEditor";
import GymLimitNote from "../../components/staff/GymLimitNote";
import { isOpen } from "../../utils/format";
import { gymUsage } from "../../utils/plans";

// Everything about one gym: its details, its equipment, and closing or reopening it.
export default function Gym() {
  const { data, reload } = useOutletContext();
  const { id } = useParams();
  const [editing, setEditing] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const { entity, equipmentTypes, gyms, maxGyms, requests } = data;
  const gym = gyms.find((item) => String(item.gym_id) === id);

  if (!gym) {
    return (
      <div>
        <BackToGyms />
        <PageHeader title="Gym not found" description="It isn't one of your municipality's gyms." />
      </div>
    );
  }

  const open = requests.filter((request) => request.gym_id === gym.gym_id && isOpen(request)).length;
  const cannotReopen = !gym.is_active && gymUsage(gyms, maxGyms).isFull;

  async function detailsSaved() {
    await reload();
    setEditing(false);
  }

  return (
    <div>
      <BackToGyms />
      <PageHeader title={gym.gym_name} description={gym.address}>
        <Button variant={gym.is_active ? "outline" : "primary"} disabled={cannotReopen} onClick={() => setChangingStatus(true)}>
          {gym.is_active ? "Close gym" : "Reopen gym"}
        </Button>
      </PageHeader>
      {cannotReopen && <GymLimitNote maxGyms={maxGyms} />}

      <div className="grid gap-6">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <StatusBadge status={gym.is_active ? "Open" : "Closed"} />
          {gym.is_active ? "Members can find it on Explore Gyms." : "It's hidden from Explore Gyms."}
          <Link to={`/staff/maintenance?gym=${gym.gym_id}`} className="font-semibold text-primary underline">
            {open === 0 ? "No open requests" : `${open} open ${open === 1 ? "request" : "requests"}`}
          </Link>
        </p>

        <EquipmentEditor gym={gym} equipmentTypes={equipmentTypes} onChange={reload} />

        <Card className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-primary">Details</h2>
            {!editing && <Button variant="outline" onClick={() => setEditing(true)}>Edit details</Button>}
          </div>
          {editing ? (
            <div className="mt-4 max-w-2xl">
              <GymForm entity={entity} gym={gym} gyms={gyms} onSaved={detailsSaved} onCancel={() => setEditing(false)} />
            </div>
          ) : (
            <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Map position</dt>
                <dd className="mt-0.5">{gym.latitude == null || gym.longitude == null ? "Not set, so it isn't on the map" : `${Number(gym.latitude)}, ${Number(gym.longitude)}`}</dd>
              </div>
              <div>
                <dt className="text-muted">Accessibility</dt>
                <dd className="mt-0.5 wrap-anywhere">{gym.accessibility_info || "Not added yet"}</dd>
              </div>
            </dl>
          )}
        </Card>
      </div>

      {changingStatus && <GymStatusDialog gym={gym} onSaved={reload} onClose={() => setChangingStatus(false)} />}
    </div>
  );
}
