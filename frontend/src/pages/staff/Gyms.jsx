import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import FormDialog from "../../components/dashboard/FormDialog";
import GymDialog from "../../components/dashboard/GymDialog";
import GymStatusDialog from "../../components/dashboard/GymStatusDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import Select from "../../components/dashboard/Select";
import StatusBadge from "../../components/dashboard/StatusBadge";
import Table from "../../components/dashboard/Table";
import { api } from "../../services/api";
import { gymUsage } from "../../utils/plans";

const CONDITIONS = ["Good", "Fair", "Poor", "Needs Repair"];

// Types this gym doesn't list yet; the database allows one row per type.
function availableTypes(gym, equipmentTypes) {
  return equipmentTypes.filter((type) => type.is_active
    && !gym.inventory.some((item) => item.equipment_type_id === type.equipment_type_id));
}

export default function Gyms() {
  const { data, reload } = useOutletContext();
  const { current, entity, equipmentTypes, gyms } = data;
  const usage = gymUsage(gyms, current.max_gyms);
  // { gym, item } while editing, or { gym } while adding.
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  // The open gym dialog: { type: "save" | "status", gym }. No gym means a new one.
  const [gymDialog, setGymDialog] = useState(null);

  async function saveItem({ equipment_type_id, quantity, condition_status }) {
    const path = `/api/gyms/${editing.gym.gym_id}/inventory`;
    const body = { quantity: Number(quantity), condition_status };
    if (editing.item) await api.put(`${path}/${editing.item.equipment_type_id}`, body);
    else await api.post(path, { ...body, equipment_type_id: Number(equipment_type_id) });
    await reload();
  }

  async function removeItem() {
    await api.delete(`/api/gyms/${removing.gym.gym_id}/inventory/${removing.item.equipment_type_id}`);
    await reload();
  }

  return (
    <div>
      <PageHeader title="Gyms & equipment" description="Add your gyms, and keep each one's equipment list up to date.">
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted">{usage.text}</span>
          <Button onClick={() => setGymDialog({ type: "save" })} disabled={usage.isFull}>Add gym</Button>
        </div>
      </PageHeader>

      {usage.isFull && (
        <p className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4">
          You've reached your plan's limit. {current.plan_name} allows {current.max_gyms} open at a time. To add or reopen one, close another or contact Vigor to change plans.
        </p>
      )}

      {gyms.length === 0 && <p className="text-muted">Your municipality has no gyms yet.</p>}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {gyms.map((gym) => (
          <Card key={gym.gym_id} className="min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-primary">{gym.gym_name}</h2>
                <p className="text-sm text-muted">{gym.address}{!gym.is_active && " · Closed"}</p>
              </div>
              <div className="flex gap-4">
                <RowAction onClick={() => setGymDialog({ type: "save", gym })} aria-label={`Edit ${gym.gym_name}`}>Edit</RowAction>
                <RowAction
                  danger={Boolean(gym.is_active)} disabled={!gym.is_active && usage.isFull}
                  onClick={() => setGymDialog({ type: "status", gym })}
                  aria-label={`${gym.is_active ? "Close" : "Reopen"} ${gym.gym_name}`}
                >
                  {gym.is_active ? "Close" : "Reopen"}
                </RowAction>
              </div>
            </div>
            <Table headers={["Equipment", "Quantity", "Condition", "Actions"]} empty="No equipment listed yet.">
              {gym.inventory.map((item) => (
                <tr key={item.equipment_type_id}>
                  <td className="font-medium">{item.equipment_name}</td>
                  <td>{item.quantity}</td>
                  <td><StatusBadge status={item.condition_status} /></td>
                  <td>
                    <div className="flex gap-4">
                      <RowAction onClick={() => setEditing({ gym, item })}>Edit</RowAction>
                      <RowAction danger onClick={() => setRemoving({ gym, item })}>Remove</RowAction>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
            {availableTypes(gym, equipmentTypes).length > 0 && (
              <div className="mt-2"><RowAction onClick={() => setEditing({ gym })}>Add equipment</RowAction></div>
            )}
          </Card>
        ))}
      </div>

      {gymDialog?.type === "save" && (
        <GymDialog entity={entity} gym={gymDialog.gym} gyms={gyms} onSaved={reload} onClose={() => setGymDialog(null)} />
      )}
      {gymDialog?.type === "status" && (
        <GymStatusDialog gym={gymDialog.gym} onSaved={reload} onClose={() => setGymDialog(null)} />
      )}
      {editing && (
        <FormDialog
          title={editing.item ? `${editing.item.equipment_name} at ${editing.gym.gym_name}` : `Add equipment to ${editing.gym.gym_name}`}
          submitLabel={editing.item ? "Save changes" : "Add equipment"}
          onSubmit={saveItem} onClose={() => setEditing(null)}
        >
          {!editing.item && (
            <Select
              label="Equipment" name="equipment_type_id"
              options={availableTypes(editing.gym, equipmentTypes).map((type) => ({
                value: String(type.equipment_type_id), label: type.equipment_name,
              }))}
            />
          )}
          <Input label="Quantity" name="quantity" type="number" min="0" step="1" defaultValue={editing.item?.quantity ?? 1} required />
          <Select label="Condition" name="condition_status" defaultValue={editing.item?.condition_status ?? "Good"} options={CONDITIONS} />
        </FormDialog>
      )}
      {removing && (
        <FormDialog
          title={`Remove ${removing.item.equipment_name}?`} submitLabel="Remove equipment" danger
          onSubmit={removeItem} onClose={() => setRemoving(null)}
        >
          <p className="text-sm text-muted">
            It will no longer be listed at {removing.gym.gym_name}. If it's only broken, change its condition to Needs Repair instead.
          </p>
        </FormDialog>
      )}
    </div>
  );
}
