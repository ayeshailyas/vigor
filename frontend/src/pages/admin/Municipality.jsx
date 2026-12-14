import { useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import AccountManager from "../../components/dashboard/AccountManager";
import BackLink from "../../components/dashboard/BackLink";
import InlineForm from "../../components/dashboard/InlineForm";
import PageHeader from "../../components/dashboard/PageHeader";
import StatusBadge from "../../components/dashboard/StatusBadge";
import { api } from "../../services/api";
import { isDueSoon, paidUntil, shownSubscription } from "../../utils/billing";
import { gymUsage } from "../../utils/plans";

const contactDetails = [["Email", "contact_email"], ["Phone", "contact_phone"], ["Address", "address"]];

function ContactCard({ entity, reload }) {
  const [editing, setEditing] = useState(false);

  async function save({ entity_name, contact_email, contact_phone, address }) {
    await api.put(`/api/municipal-entities/${entity.entity_id}`, {
      entity_name,
      contact_email: contact_email || null,
      contact_phone: contact_phone || null,
      address: address || null,
    });
    await reload();
    setEditing(false);
  }

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-primary">Contact details</h2>
        {!editing && <Button variant="outline" onClick={() => setEditing(true)} aria-label="Edit contact details">Edit</Button>}
      </div>
      {editing ? (
        <InlineForm label="Edit contact details" submitLabel="Save changes" onSubmit={save} onCancel={() => setEditing(false)} className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Name" name="entity_name" defaultValue={entity.entity_name} maxLength={150} required autoFocus />
            <Input label="Contact email" name="contact_email" type="email" defaultValue={entity.contact_email ?? ""} maxLength={255} />
            <Input label="Contact phone" name="contact_phone" type="tel" defaultValue={entity.contact_phone ?? ""} maxLength={30} />
            <Input label="Address" name="address" defaultValue={entity.address ?? ""} maxLength={255} />
          </div>
        </InlineForm>
      ) : (
        <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-3">
          {contactDetails.map(([label, key]) => (
            <div key={key}>
              <dt className="text-muted">{label}</dt>
              <dd className="mt-0.5 wrap-anywhere">{entity[key] || "Not added yet"}</dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}

// One city's contact details and staff accounts. Its subscription is managed in Billing.
export default function Municipality() {
  const { data, reload } = useOutletContext();
  const { id } = useParams();
  const entity = data.entities.find((item) => String(item.entity_id) === id);
  const back = <BackLink to="/admin/municipalities">All municipalities</BackLink>;

  if (!entity) return <div>{back}<PageHeader title="Municipality not found" /></div>;

  const subscription = shownSubscription(entity);
  return (
    <div>
      {back}
      <PageHeader title={entity.entity_name} />
      <p className="-mt-3 mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {subscription ? (
          <>
            <StatusBadge status={isDueSoon(subscription) ? "Due soon" : subscription.subscription_status} />
            <span>{subscription.plan_name} plan</span>
            <span className="text-muted">{paidUntil(subscription)}</span>
          </>
        ) : <span className="text-muted">No subscription</span>}
        <span className="text-muted">{gymUsage(entity.gyms, entity.current?.max_gyms).text}</span>
        <Link to={`/admin/billing?city=${entity.entity_id}`} className="font-semibold text-primary underline">Billing</Link>
      </p>

      <div className="grid gap-6">
        <ContactCard key={entity.entity_id} entity={entity} reload={reload} />
        <Card className="min-w-0">
          <AccountManager
            title="Staff" noun="staff member" accounts={entity.staff} canHaveManagers
            path={`/api/municipal-entities/${entity.entity_id}/staff`} reload={reload}
          />
        </Card>
      </div>
    </div>
  );
}
