import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import GymQrDialog from "../../components/dashboard/GymQrDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";

export default function CheckinCodes() {
  const { entities, gyms } = useOutletContext().data;
  const [selected, setSelected] = useState(null);
  const cities = entities
    .map((entity) => ({ ...entity, gyms: gyms.filter((gym) => gym.entity_id === entity.entity_id) }))
    .filter((entity) => entity.gyms.length > 0);

  return (
    <div>
      <PageHeader title="Check-in codes" description="QR codes to print and post at each gym. Members scan them to check in." />

      {cities.length === 0 && <p className="text-muted">No active gyms yet.</p>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {cities.map((city) => (
          <Card key={city.entity_id} className="min-w-0">
            <h2 className="text-xl font-bold text-primary">{city.entity_name}</h2>
            <ul className="mt-2 divide-y divide-border">
              {city.gyms.map((gym) => (
                <li key={gym.gym_id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium wrap-anywhere">{gym.gym_name}</p>
                    <p className="text-muted wrap-anywhere">{gym.address}</p>
                  </div>
                  <RowAction onClick={() => setSelected(gym)} aria-label={`View code for ${gym.gym_name}`}>View code</RowAction>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      {selected && <GymQrDialog gym={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
