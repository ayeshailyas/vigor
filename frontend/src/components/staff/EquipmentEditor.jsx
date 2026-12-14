import { useState } from "react";
import EquipmentRow from "./EquipmentRow";
import Button from "../Button";
import Card from "../Card";
import Input from "../Input";
import InlineForm from "../dashboard/InlineForm";
import Select from "../dashboard/Select";
import { api } from "../../services/api";
import { CONDITIONS } from "../../utils/equipment";

// A gym's equipment, edited right in the list. The form to add some stays open until it's
// closed, so several can be added in a row.
export default function EquipmentEditor({ gym, equipmentTypes, onChange }) {
  const [adding, setAdding] = useState(gym.inventory.length === 0);
  const path = `/api/gyms/${gym.gym_id}/inventory`;

  // The database allows one row per type.
  const available = equipmentTypes.filter((type) => type.is_active
    && !gym.inventory.some((item) => item.equipment_type_id === type.equipment_type_id));

  async function add({ equipment_type_id, quantity, condition_status }) {
    await api.post(path, { equipment_type_id: Number(equipment_type_id), quantity: Number(quantity), condition_status });
    await onChange();
  }

  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-primary">Equipment</h2>
          <p className="mt-1 text-sm text-muted">{gym.inventory.length > 0 ? "Changes save as you make them." : "No equipment listed yet."}</p>
        </div>
        {available.length > 0 && !adding && <Button variant="outline" onClick={() => setAdding(true)}>Add equipment</Button>}
      </div>

      {adding && available.length > 0 && (
        // A new key after each one clears the form for the next.
        <InlineForm
          key={gym.inventory.length} label="Add equipment" submitLabel="Add" cancelLabel="Done"
          onSubmit={add} onCancel={() => setAdding(false)} className="mt-4 rounded-lg bg-background p-4"
        >
          <div className="grid grid-cols-2 gap-4 md:grid-cols-[minmax(0,1fr)_6rem_10rem]">
            <div className="col-span-2 grid md:col-span-1">
              <Select
                label="Equipment" name="equipment_type_id"
                options={available.map((type) => ({ value: String(type.equipment_type_id), label: type.equipment_name }))}
              />
            </div>
            <Input label="Quantity" name="quantity" type="number" min="0" step="1" defaultValue={1} required />
            <Select label="Condition" name="condition_status" defaultValue="Good" options={CONDITIONS} />
          </div>
        </InlineForm>
      )}

      <ul className="mt-3 divide-y divide-border text-sm">
        {gym.inventory.map((item) => <EquipmentRow key={item.equipment_type_id} item={item} path={path} onChange={onChange} />)}
      </ul>
    </Card>
  );
}
