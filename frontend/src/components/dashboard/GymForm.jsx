import { useState } from "react";
import Input from "../Input";
import InlineForm from "./InlineForm";
import LocationPicker from "./LocationPicker";
import TextArea from "./TextArea";
import { api } from "../../services/api";

const hasLocation = (gym) => gym?.latitude != null && gym?.longitude != null;

function toPosition(latitude, longitude) {
  if (latitude === "" || longitude === "") return null;
  const position = [Number(latitude), Number(longitude)];
  return Math.abs(position[0]) <= 90 && Math.abs(position[1]) <= 180 ? position : null;
}

// Adds a gym to `entity`, or edits `gym`. `gyms` are the city's other gyms, so
// the map can start near them. onSaved gets the saved gym.
export default function GymForm({ entity, gym, gyms = [], onSaved, onCancel }) {
  const [latitude, setLatitude] = useState(hasLocation(gym) ? String(gym.latitude) : "");
  const [longitude, setLongitude] = useState(hasLocation(gym) ? String(gym.longitude) : "");
  const neighbour = gyms.find(hasLocation);

  async function save({ gym_name, address, accessibility_info }) {
    const body = {
      gym_name,
      address,
      latitude: Number(latitude),
      longitude: Number(longitude),
      accessibility_info: accessibility_info || null,
    };
    await onSaved(gym
      ? await api.put(`/api/gyms/${gym.gym_id}`, body)
      : await api.post("/api/gyms", { ...body, entity_id: entity.entity_id }));
  }

  function pick(lat, lng) {
    setLatitude(lat.toFixed(6));
    setLongitude(lng.toFixed(6));
  }

  return (
    <InlineForm
      label={gym ? `Edit ${gym.gym_name}` : "Add a gym"}
      submitLabel={gym ? "Save changes" : "Add gym"} onSubmit={save} onCancel={onCancel}
    >
      <div className="grid gap-x-8 gap-y-4 lg:grid-cols-2">
        <div className="grid content-start gap-4">
          <Input label="Name" name="gym_name" defaultValue={gym?.gym_name} maxLength={150} required />
          <Input label="Address" name="address" defaultValue={gym?.address} maxLength={255} required />
          <TextArea
            label="Accessibility (optional)" name="accessibility_info" defaultValue={gym?.accessibility_info ?? ""}
            maxLength={1000} placeholder="For example, paved approach and a wide entrance"
          />
        </div>
        <div className="grid content-start gap-2">
          <p className="text-sm font-medium">Location</p>
          <p className="text-sm text-muted">Click the map where the gym is, or type its coordinates.</p>
          <LocationPicker
            position={toPosition(latitude, longitude)}
            near={neighbour && [Number(neighbour.latitude), Number(neighbour.longitude)]} onPick={pick}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Latitude" type="number" min="-90" max="90" step="any" required
              value={latitude} onChange={(event) => setLatitude(event.target.value)}
            />
            <Input
              label="Longitude" type="number" min="-180" max="180" step="any" required
              value={longitude} onChange={(event) => setLongitude(event.target.value)}
            />
          </div>
        </div>
      </div>
    </InlineForm>
  );
}
