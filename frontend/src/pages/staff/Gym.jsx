import { useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import GymForm from "../../components/dashboard/GymForm";
import GymStatusDialog from "../../components/dashboard/GymStatusDialog";
import BackLink from "../../components/dashboard/BackLink";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import StatusBadge from "../../components/dashboard/StatusBadge";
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
        <BackLink to="/staff/gyms">All gyms</BackLink>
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

  // Editing the details takes over the page, so it isn't mixed up with the equipment.
  if (editing) {
    return (
      <div>
        <PageHeader title="Edit gym details" description={gym.gym_name} />
        <Card>
          <GymForm entity={entity} gym={gym} gyms={gyms} onSaved={detailsSaved} onCancel={() => setEditing(false)} />
        </Card>
      </div>
    );
  }

  return (
    <div>
      <BackLink to="/staff/gyms">All gyms</BackLink>
      <PageHeader title={gym.gym_name} description={gym.address}>
        <Button variant="outline" onClick={() => setEditing(true)}>Edit details</Button>
      </PageHeader>
      {cannotReopen && <GymLimitNote maxGyms={maxGyms} />}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <EquipmentEditor key={gym.gym_id} gym={gym} equipmentTypes={equipmentTypes} onChange={reload} />

        <Card className="min-w-0">
          <h2 className="text-xl font-bold text-primary">Details</h2>
          <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-1">
            <div>
              <dt className="text-muted">Status</dt>
              <dd className="mt-1">
                <StatusBadge status={gym.is_active ? "Open" : "Closed"} />
                <p className="mt-1">{gym.is_active ? "Members can find it on Explore Gyms." : "It's hidden from Explore Gyms."}</p>
              </dd>
            </div>
            <div>
              <dt className="text-muted">Maintenance</dt>
              <dd className="mt-0.5">
                <Link to={`/staff/maintenance?gym=${gym.gym_id}`} className="font-semibold text-primary underline">
                  {open === 0 ? "No open requests" : `${open} open ${open === 1 ? "request" : "requests"}`}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-muted">Accessibility</dt>
              <dd className="mt-0.5 wrap-anywhere">{gym.accessibility_info || "Not added yet"}</dd>
            </div>
            <div>
              <dt className="text-muted">Map position</dt>
              <dd className="mt-0.5">{gym.latitude == null || gym.longitude == null ? "Not set, so it isn't on the map" : `${Number(gym.latitude)}, ${Number(gym.longitude)}`}</dd>
            </div>
          </dl>
          <div className="mt-5 border-t border-border pt-4">
            <RowAction danger={Boolean(gym.is_active)} disabled={cannotReopen} onClick={() => setChangingStatus(true)}>
              {gym.is_active ? "Close gym" : "Reopen gym"}
            </RowAction>
          </div>
        </Card>
      </div>

      {changingStatus && <GymStatusDialog gym={gym} onSaved={reload} onClose={() => setChangingStatus(false)} />}
    </div>
  );
}
