import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Button from "./Button";
import Card from "./Card";
import { useAuth } from "../context/auth";
import { api } from "../services/api";
import { loginState } from "../utils/authRedirect";

export default function EquipmentReportForm({ gym, equipment, isLive, onReport }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  // Real reports need a real gym and a member account.
  const canSend = isLive && user?.role === "Member";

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

    const report = { equipment_type_id: equipmentType.equipment_type_id, description };
    if (canSend) {
      setBusy(true);
      setMessage("");
      try {
        await api.post(`/api/gyms/${gym.gym_id}/maintenance-requests`, report);
      } catch (error) {
        setMessage(error.status ? error.message : "Couldn't reach the server. Try again in a moment.");
        return;
      } finally {
        setBusy(false);
      }
    } else {
      onReport({ ...report, gym_id: gym.gym_id });
    }
    form.reset();
    setMessage(canSend
      ? `Report sent for ${equipmentType.equipment_name} at ${gym.gym_name}. Thanks!`
      : `Demo report added for ${equipmentType.equipment_name}. It wasn't sent to the city.`);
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
            {!canSend && (
              <p className="text-sm text-muted">
                This is a demo report and won't be sent.{" "}
                {isLive && (
                  <>
                    <Link to="/login" state={loginState(location)} className="font-semibold text-primary underline">
                      Log in with a member account
                    </Link>{" "}
                    to report it to the city.
                  </>
                )}
              </p>
            )}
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
