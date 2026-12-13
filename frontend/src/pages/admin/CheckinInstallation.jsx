import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import ExportButton from "../../components/dashboard/ExportButton";
import GymQrDialog from "../../components/dashboard/GymQrDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import { gymSheet } from "../../utils/reports";

// The QR codes Vigor posts at each gym. City employees manage the gyms themselves.
export default function CheckinInstallation() {
  const { data } = useOutletContext();
  const [codeFor, setCodeFor] = useState(null);

  return (
    <div>
      <PageHeader
        title="Check-in installation"
        description="Print each gym's QR code and post it there so members can check in. Cities add and edit their own gyms."
      >
        <ExportButton name="gyms" getSheets={() => [gymSheet(data.entities)]} />
      </PageHeader>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {data.entities.map((entity) => (
          <Card key={entity.entity_id} className="min-w-0">
            <h2 className="text-xl font-bold text-primary">{entity.entity_name}</h2>
            {entity.gyms.length === 0 && <p className="mt-2 text-sm text-muted">No gyms yet. The city's employees add them.</p>}
            <ul className="mt-2 divide-y divide-border">
              {entity.gyms.map((gym) => (
                <li key={gym.gym_id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                  <div className="min-w-48 flex-1 text-sm">
                    <p className="font-medium wrap-anywhere">{gym.gym_name}</p>
                    <p className="text-muted wrap-anywhere">{gym.address}{!gym.is_active && " · Closed"}</p>
                  </div>
                  {Boolean(gym.is_active) && (
                    <RowAction onClick={() => setCodeFor(gym)} aria-label={`View code for ${gym.gym_name}`}>View code</RowAction>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      {codeFor && <GymQrDialog gym={codeFor} onClose={() => setCodeFor(null)} />}
    </div>
  );
}
