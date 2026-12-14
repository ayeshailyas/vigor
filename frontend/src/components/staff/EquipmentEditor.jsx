import { useState } from "react";
import Button from "../Button";
import Card from "../Card";
import Input from "../Input";
import FormDialog from "../dashboard/FormDialog";
import InlineForm from "../dashboard/InlineForm";
import RowAction from "../dashboard/RowAction";
import Select from "../dashboard/Select";
import StatusBadge from "../dashboard/StatusBadge";
import { api } from "../../services/api";

const CONDITIONS = ["Good", "Fair", "Poor", "Needs Repair"];

// A gym's equipment list, where each row turns into a form to edit it.
export default function EquipmentEditor({ gym, equipmentTypes, onChange }) {
  // An equipment type's ID while editing it, or "new".
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const path = `/api/gyms/${gym.gym_id}/inventory`;
  const close = () => setEditing(null);

  // The database allows one row per type.
  const available = equipmentTypes.filter((type) => type.is_active
    && !gym.inventory.some((item) => item.equipment_type_id === type.equipment_type_id));

  async function save({ equipment_type_id, quantity, condition_status }, item) {
    const body = { quantity: Number(quantity), condition_status };
    if (item) await api.put(`${path}/${item.equipment_type_id}`, body);
    else await api.post(path, { ...body, equipment_type_id: Number(equipment_type_id) });
    await onChange();
    close();
  }

  async function remove() {
    await api.delete(`${path}/${removing.equipment_type_id}`);
    await onChange();
    close();
  }

  const form = (item) => (
    <InlineForm
      label={item ? `Edit ${item.equipment_name}` : "Add equipment"} submitLabel={item ? "Save" : "Add equipment"}
      onSubmit={(fields) => save(fields, item)} onCancel={close} className="rounded-lg bg-background p-4"
      actions={item && <span className="ml-auto"><RowAction danger onClick={() => setRemoving(item)}>Remove</RowAction></span>}
    >
      {item ? <p className="font-semibold">{item.equipment_name}</p> : (
        <Select
          label="Equipment" name="equipment_type_id" autoFocus
          options={available.map((type) => ({ value: String(type.equipment_type_id), label: type.equipment_name }))}
        />
      )}
      <div className="grid grid-cols-2 gap-4">
        <Input label="Quantity" name="quantity" type="number" min="0" step="1" defaultValue={item?.quantity ?? 1} required autoFocus={Boolean(item)} />
        <Select label="Condition" name="condition_status" defaultValue={item?.condition_status ?? "Good"} options={CONDITIONS} />
      </div>
    </InlineForm>
  );

  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-primary">Equipment</h2>
        {available.length > 0 && editing !== "new" && <Button variant="outline" onClick={() => setEditing("new")}>Add equipment</Button>}
      </div>
      {editing === "new" && <div className="mt-4">{form()}</div>}
      {gym.inventory.length === 0 && editing !== "new" && <p className="mt-3 text-muted">No equipment listed yet.</p>}
      <ul className="mt-2 divide-y divide-border text-sm">
        {gym.inventory.map((item) => (
          <li key={item.equipment_type_id} className="py-3">
            {editing === item.equipment_type_id ? form(item) : (
              <div className="flex items-center gap-4">
                <p className="min-w-0 flex-1">
                  <span className="font-medium">{item.equipment_name}</span>
                  <span className="text-muted"> <span aria-hidden="true">×</span><span className="sr-only">, quantity </span>{item.quantity}</span>
                </p>
                <StatusBadge status={item.condition_status} />
                <RowAction onClick={() => setEditing(item.equipment_type_id)} aria-label={`Edit ${item.equipment_name}`}>Edit</RowAction>
              </div>
            )}
          </li>
        ))}
      </ul>

      {removing && (
        <FormDialog
          title={`Remove ${removing.equipment_name}?`} submitLabel="Remove equipment" danger
          onSubmit={remove} onClose={() => setRemoving(null)}
        >
          <p className="text-sm text-muted">
            It will no longer be listed at {gym.gym_name}. If it's only broken, change its condition to Needs Repair instead.
          </p>
        </FormDialog>
      )}
    </Card>
  );
}
