import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import AccountManager from "../../components/dashboard/AccountManager";
import ExportButton from "../../components/dashboard/ExportButton";
import FormDialog from "../../components/dashboard/FormDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import StatusBadge from "../../components/dashboard/StatusBadge";
import { api } from "../../services/api";
import { isOnboarding } from "../../utils/onboarding";
import { municipalitySheets } from "../../utils/reports";

function MunicipalityCard({ entity, payments, onEdit, reload }) {
  const gymCount = entity.gyms.filter((gym) => gym.is_active).length;
  return (
    <Card className="min-w-0">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-bold text-primary">{entity.entity_name}</h3>
        <RowAction onClick={onEdit}>Edit</RowAction>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        <StatusBadge status={entity.current?.subscription_status ?? "Inactive"} />
        {entity.current && <span>{entity.current.plan_name} plan</span>}
        <span className="text-muted">{gymCount} active {gymCount === 1 ? "gym" : "gyms"}</span>
        {isOnboarding(entity, payments) && (
          <Link to="/admin/onboarding" className="font-semibold text-primary underline-offset-4 hover:underline">Finish setup</Link>
        )}
      </div>
      <div className="mt-3 text-sm text-muted">
        {[entity.contact_email, entity.contact_phone, entity.address].filter(Boolean).map((line) => <p key={line}>{line}</p>)}
      </div>

      <div className="mt-4 border-t border-border pt-4">
        <AccountManager
          title="Employees" noun="employee" accounts={entity.staff} canHaveManagers
          path={`/api/municipal-entities/${entity.entity_id}/staff`} reload={reload}
        />
      </div>
    </Card>
  );
}

export default function Municipalities() {
  const { data, reload } = useOutletContext();
  const { entities, payments } = data;
  // null, {} for a new municipality, or the one being edited.
  const [editing, setEditing] = useState(null);

  const isActive = (entity) => entity.current?.subscription_status === "Active";
  const sections = [
    {
      title: "Active",
      description: "Their subscription is active, so employees can use their dashboard.",
      empty: "No municipality has an active subscription.",
      items: entities.filter(isActive),
    },
    {
      title: "Inactive",
      description: "Their subscription is pending, suspended, ended, or was never started. Employees can't use their dashboard.",
      empty: "Every municipality has an active subscription.",
      items: entities.filter((entity) => !isActive(entity)),
    },
  ];

  async function saveEntity({ entity_name, contact_email, contact_phone, address }) {
    const body = {
      entity_name,
      contact_email: contact_email || null,
      contact_phone: contact_phone || null,
      address: address || null,
    };
    if (editing.entity_id) await api.put(`/api/municipal-entities/${editing.entity_id}`, body);
    else await api.post("/api/municipal-entities", body);
    await reload();
  }

  return (
    <div>
      <PageHeader title="Municipalities" description="Contact details and employee accounts. Create a city's first manager, and they can add the rest of their team.">
        <div className="flex flex-wrap items-start gap-3">
          <ExportButton name="municipalities" getSheets={() => municipalitySheets(entities)} />
          <Button onClick={() => setEditing({})}>New municipality</Button>
        </div>
      </PageHeader>

      <div className="space-y-10">
        {sections.map(({ title, description, empty, items }) => (
          <section key={title}>
            <h2 className="text-xl font-bold text-primary">
              {title}<span className="ml-2 text-base font-medium text-muted">{items.length}</span>
            </h2>
            <p className="mb-4 mt-1 text-sm text-muted">{items.length > 0 ? description : empty}</p>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {items.map((entity) => (
                <MunicipalityCard
                  key={entity.entity_id} entity={entity} payments={payments}
                  onEdit={() => setEditing(entity)} reload={reload}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {editing && (
        <FormDialog
          title={editing.entity_id ? `Edit ${editing.entity_name}` : "New municipality"}
          submitLabel={editing.entity_id ? "Save changes" : "Add municipality"}
          onSubmit={saveEntity} onClose={() => setEditing(null)}
        >
          <Input label="Name" name="entity_name" defaultValue={editing.entity_name} maxLength={150} required />
          <Input label="Contact email" name="contact_email" type="email" defaultValue={editing.contact_email ?? ""} maxLength={255} />
          <Input label="Contact phone" name="contact_phone" type="tel" defaultValue={editing.contact_phone ?? ""} maxLength={30} />
          <Input label="Address" name="address" defaultValue={editing.address ?? ""} maxLength={255} />
        </FormDialog>
      )}
    </div>
  );
}
