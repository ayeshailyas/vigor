import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Input from "../../components/Input";
import ExpandableRow from "../../components/dashboard/ExpandableRow";
import ExportButton from "../../components/dashboard/ExportButton";
import GymQrDialog from "../../components/dashboard/GymQrDialog";
import ListSection from "../../components/dashboard/ListSection";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import StatusBadge from "../../components/dashboard/StatusBadge";
import { gymUsage } from "../../utils/plans";
import { gymSheet } from "../../utils/reports";

// The gyms to show for a search: all of a city's when its own name matches.
function matchingGyms({ entity_name, gyms }, search) {
  const matches = (text) => text.toLowerCase().includes(search);
  return matches(entity_name) ? gyms : gyms.filter((gym) => matches(gym.gym_name) || matches(gym.address));
}

function GymRow({ gym, onViewCode }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3 text-sm">
      <div className="grid min-w-0 flex-1 gap-x-6 md:grid-cols-2">
        <p className="font-medium wrap-anywhere">{gym.gym_name}</p>
        <p className="text-muted wrap-anywhere">{gym.address}</p>
      </div>
      {gym.is_active
        ? <RowAction onClick={onViewCode} aria-label={`View code for ${gym.gym_name}`}>View code</RowAction>
        : <StatusBadge status="Closed" />}
    </li>
  );
}

// The QR codes Vigor posts at each gym. City staff manage the gyms themselves.
export default function CheckinInstallation() {
  const { data } = useOutletContext();
  const [codeFor, setCodeFor] = useState(null);
  const [text, setText] = useState("");
  const search = text.trim().toLowerCase();

  const cities = data.entities
    .map((entity) => ({ entity, gyms: matchingGyms(entity, search) }))
    .filter(({ gyms }) => gyms.length > 0);
  const withoutGyms = data.entities.filter((entity) => entity.gyms.length === 0);

  return (
    <div>
      <PageHeader
        title="Check-in installation"
        description="Print each gym's QR code and post it there so members can check in. Cities add and edit their own gyms."
      >
        <ExportButton name="gyms" getSheets={() => [gymSheet(data.entities)]} />
      </PageHeader>

      <div className="mb-8 max-w-md">
        <Input label="Find a gym" type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder="Gym, address, or city" />
      </div>

      <ListSection title="Municipalities" empty={search ? "No gyms match your search." : "No city has added a gym yet."}>
        {cities.map(({ entity, gyms }) => (
          <ExpandableRow
            key={entity.entity_id} open={Boolean(search)}
            summary={(
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-1">
                <h3 className="font-semibold text-primary wrap-anywhere">{entity.entity_name}</h3>
                <p className="text-sm text-muted">{search ? `${gyms.length} found` : gymUsage(gyms).text}</p>
              </div>
            )}
          >
            <ul className="divide-y divide-border">
              {gyms.map((gym) => <GymRow key={gym.gym_id} gym={gym} onViewCode={() => setCodeFor(gym)} />)}
            </ul>
          </ExpandableRow>
        ))}
      </ListSection>
      {!search && withoutGyms.length > 0 && (
        <p className="mt-4 text-sm text-muted">No gyms added yet: {withoutGyms.map((entity) => entity.entity_name).join(", ")}</p>
      )}

      {codeFor && <GymQrDialog gym={codeFor} onClose={() => setCodeFor(null)} />}
    </div>
  );
}
