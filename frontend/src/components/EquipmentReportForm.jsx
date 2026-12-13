import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Button from "./Button";
import Card from "./Card";
import { useAuth } from "../context/auth";
import { api } from "../services/api";
import { loginState } from "../utils/authRedirect";

export default function EquipmentReportForm({ gym, equipment }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const description = fields.get("description").trim();
    const equipmentType = equipment.find(
      (type) => String(type.equipment_type_id) === fields.get("equipment"),
    );

    if (!equipmentType || !description) {
      setMessage("Select equipment and describe the issue.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      await api.post(`/api/gyms/${gym.gym_id}/maintenance-requests`, {
        equipment_type_id: equipmentType.equipment_type_id, description,
      });
    } catch (error) {
      setMessage(error.status ? error.message : "Couldn't reach the server. Try again in a moment.");
      return;
    } finally {
      setBusy(false);
    }
    form.reset();
    setMessage(`Report sent for ${equipmentType.equipment_name} at ${gym.gym_name}. Thanks!`);
  }

  return (
    <Card className="mt-5">
      <details>
        <summary className="cursor-pointer font-semibold text-primary">Report an issue</summary>
        <p className="mt-3 text-sm text-muted">{gym.gym_name} · {gym.address}</p>
        {equipment.length === 0 && <p className="mt-3">This gym has no listed equipment to report.</p>}
        {equipment.length > 0 && !user && (
          <p className="mt-3 text-sm text-muted">
            <Link to="/login" state={loginState(location)} className="font-semibold text-primary underline">Log in</Link>{" "}
            to report an issue to the city.
          </p>
        )}
        {equipment.length > 0 && user && user.role !== "Member" && (
          <p className="mt-3 text-sm text-muted">Only member accounts can report issues.</p>
        )}
        {equipment.length > 0 && user?.role === "Member" && (
          <form className="mt-4 grid max-w-xl gap-4" onSubmit={handleSubmit}>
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
            <Button type="submit" disabled={busy} className="justify-self-start">Submit report</Button>
            <p role="status" className={message ? "text-sm" : "sr-only"}>{message}</p>
          </form>
        )}
      </details>
    </Card>
  );
}
