import FormDialog from "./FormDialog";
import { api } from "../../services/api";

// Confirms closing an open gym, or reopening a closed one.
export default function GymStatusDialog({ gym, onSaved, onClose }) {
  async function save() {
    await api.put(`/api/gyms/${gym.gym_id}`, { is_active: !gym.is_active });
    await onSaved();
  }

  return (
    <FormDialog
      title={`${gym.is_active ? "Close" : "Reopen"} ${gym.gym_name}?`} submitLabel={gym.is_active ? "Close gym" : "Reopen gym"}
      danger={Boolean(gym.is_active)} onSubmit={save} onClose={onClose}
    >
      <p className="text-sm text-muted">
        {gym.is_active
          ? "It comes off the Explore Gyms map. Its equipment, reviews, and reports are kept, and you can reopen it any time."
          : "It goes back on the Explore Gyms map."}
      </p>
    </FormDialog>
  );
}
