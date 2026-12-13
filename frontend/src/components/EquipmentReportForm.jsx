import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "./Button";
import Card from "./Card";
import { useAuth } from "../context/auth";

export default function EquipmentReportForm({ gym, equipment, onReport }) {
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { user } = useAuth();

  function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const description = fields.get("description").trim();
    const equipmentType = equipment.find(
      (type) => String(type.equipment_type_id) === fields.get("equipment"),
    );

    setSubmitted(false);
    if (!equipmentType || !description) {
      setMessage("Select equipment and describe the issue.");
      return;
    }

    onReport({
      gym_id: gym.gym_id,
      equipment_type_id: equipmentType.equipment_type_id,
      description,
    });
    form.reset();
    setSubmitted(true);
    setMessage(`Report submitted for ${equipmentType.equipment_name} at ${gym.gym_name}.`);
  }

  return (
    <Card className="mt-5">
      <details>
        <summary className="cursor-pointer font-semibold text-primary">Report an issue</summary>
        <p className="mt-3 text-sm text-muted">{gym.gym_name} · {gym.address}</p>
        {equipment.length === 0 ? (
          <p className="mt-3">This gym has no listed equipment to report.</p>
        ) : (
          <form className="mt-4 grid max-w-xl gap-4" onSubmit={handleSubmit}>
            <p className="text-sm text-muted">Demo member report. Requests reset when you reload the page.</p>
            <label className="grid gap-2 text-sm font-medium">
              Equipment
              <select name="equipment" defaultValue="" required className="rounded-lg border border-border bg-surface px-4 py-2.5">
                <option value="" disabled>Select equipment</option>
                {equipment.map((type) => (
                  <option key={type.equipment_type_id} value={type.equipment_type_id}>{type.equipment_name}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Describe the issue
              <textarea name="description" rows={3} required className="rounded-lg border border-border px-4 py-2.5" />
            </label>
            <Button type="submit" className="justify-self-start">Submit report</Button>
            <p role="status" className={message ? "text-sm" : "sr-only"}>{message}</p>
            {submitted && user?.role === "Staff" && <Link to="/preview/staff" className="text-sm font-semibold text-primary underline">Open the Staff queue</Link>}
          </form>
        )}
      </details>
    </Card>
  );
}
