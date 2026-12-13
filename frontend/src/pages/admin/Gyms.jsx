import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import ExportButton from "../../components/dashboard/ExportButton";
import GymDialog from "../../components/dashboard/GymDialog";
import GymQrDialog from "../../components/dashboard/GymQrDialog";
import GymStatusDialog from "../../components/dashboard/GymStatusDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import { gymSheet } from "../../utils/reports";

export default function Gyms() {
  const { data, reload } = useOutletContext();
  // The open dialog: { type: "add" | "edit" | "status" | "code", entity, gym }
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);

  return (
    <div>
      <PageHeader title="Gyms" description="Every city's gyms, and the QR codes to print and post at each one so members can check in.">
        <ExportButton name="gyms" getSheets={() => [gymSheet(data.entities)]} />
      </PageHeader>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {data.entities.map((entity) => (
          <Card key={entity.entity_id} className="min-w-0">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-bold text-primary">{entity.entity_name}</h2>
              <RowAction onClick={() => setDialog({ type: "add", entity })} aria-label={`Add gym for ${entity.entity_name}`}>Add gym</RowAction>
            </div>
            {entity.gyms.length === 0 && <p className="mt-2 text-sm text-muted">No gyms yet.</p>}
            <ul className="mt-2 divide-y divide-border">
              {entity.gyms.map((gym) => (
                <li key={gym.gym_id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                  <div className="min-w-48 flex-1 text-sm">
                    <p className="font-medium wrap-anywhere">{gym.gym_name}</p>
                    <p className="text-muted wrap-anywhere">{gym.address}{!gym.is_active && " · Closed"}</p>
                  </div>
                  <div className="flex gap-4">
                    {Boolean(gym.is_active) && (
                      <RowAction onClick={() => setDialog({ type: "code", gym })} aria-label={`View code for ${gym.gym_name}`}>View code</RowAction>
                    )}
                    <RowAction onClick={() => setDialog({ type: "edit", entity, gym })} aria-label={`Edit ${gym.gym_name}`}>Edit</RowAction>
                    <RowAction
                      danger={Boolean(gym.is_active)} onClick={() => setDialog({ type: "status", gym })}
                      aria-label={`${gym.is_active ? "Close" : "Reopen"} ${gym.gym_name}`}
                    >
                      {gym.is_active ? "Close" : "Reopen"}
                    </RowAction>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      {(dialog?.type === "add" || dialog?.type === "edit") && (
        <GymDialog entity={dialog.entity} gym={dialog.gym} gyms={dialog.entity.gyms} onSaved={reload} onClose={close} />
      )}
      {dialog?.type === "status" && <GymStatusDialog gym={dialog.gym} onSaved={reload} onClose={close} />}
      {dialog?.type === "code" && <GymQrDialog gym={dialog.gym} onClose={close} />}
    </div>
  );
}
