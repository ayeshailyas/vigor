import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import FormDialog from "../../components/dashboard/FormDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import StatusBadge from "../../components/dashboard/StatusBadge";
import { api } from "../../services/api";

export default function Municipalities() {
  const { data, reload } = useOutletContext();
  const { entities, gyms } = data;
  // null, {} for a new municipality, or the one being edited.
  const [editing, setEditing] = useState(null);
  const [addingStaffTo, setAddingStaffTo] = useState(null);
  const [deactivating, setDeactivating] = useState(null);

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

  async function addStaff(fields) {
    await api.post(`/api/municipal-entities/${addingStaffTo.entity_id}/staff`, fields);
    await reload();
  }

  async function deactivateStaff() {
    await api.delete(`/api/users/${deactivating.user_id}`);
    await reload();
  }

  return (
    <div>
      <PageHeader title="Municipalities" description="The cities on Vigor and the employees who manage their gyms.">
        <Button onClick={() => setEditing({})}>New municipality</Button>
      </PageHeader>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {entities.map((entity) => {
          const gymCount = gyms.filter((gym) => gym.entity_id === entity.entity_id).length;
          return (
            <Card key={entity.entity_id} className="min-w-0">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-xl font-bold text-primary">{entity.entity_name}</h2>
                <RowAction onClick={() => setEditing(entity)}>Edit</RowAction>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                <StatusBadge status={entity.current?.subscription_status ?? "No subscription"} />
                {entity.current && <span>{entity.current.plan_name} plan</span>}
                <span className="text-muted">{gymCount} active {gymCount === 1 ? "gym" : "gyms"}</span>
              </div>
              <div className="mt-3 text-sm text-muted">
                {[entity.contact_email, entity.contact_phone, entity.address].filter(Boolean).map((line) => <p key={line}>{line}</p>)}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                <h3 className="font-semibold">Employees</h3>
                <RowAction onClick={() => setAddingStaffTo(entity)}>Add employee</RowAction>
              </div>
              {entity.staff.length === 0 ? <p className="mt-2 text-sm text-muted">No employees yet.</p> : (
                <ul className="mt-1 divide-y divide-border text-sm">
                  {entity.staff.map((member) => (
                    <li key={member.user_id} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <p className="font-medium">{member.first_name} {member.last_name}</p>
                        <p className="truncate text-xs text-muted">{member.email}</p>
                      </div>
                      {member.is_active
                        ? <RowAction danger onClick={() => setDeactivating(member)}>Deactivate</RowAction>
                        : <span className="text-xs text-muted">Deactivated</span>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          );
        })}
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
      {addingStaffTo && (
        <FormDialog
          title={`Add an employee to ${addingStaffTo.entity_name}`} submitLabel="Add employee"
          onSubmit={addStaff} onClose={() => setAddingStaffTo(null)}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="First name" name="first_name" maxLength={100} required />
            <Input label="Last name" name="last_name" maxLength={100} required />
          </div>
          <Input label="Email" name="email" type="email" autoComplete="off" maxLength={255} required />
          <Input label="Temporary password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
          <p className="text-sm text-muted">Vigor doesn't email them, so you'll need to share the password yourself.</p>
        </FormDialog>
      )}
      {deactivating && (
        <FormDialog
          title={`Deactivate ${deactivating.first_name} ${deactivating.last_name}?`} submitLabel="Deactivate"
          danger onSubmit={deactivateStaff} onClose={() => setDeactivating(null)}
        >
          <p className="text-sm text-muted">They won't be able to log in again. There's no way to reactivate an account from here yet.</p>
        </FormDialog>
      )}
    </div>
  );
}
