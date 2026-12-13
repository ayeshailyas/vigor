import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import ErrorMessage from "../../components/ErrorMessage";
import FormDialog from "../../components/dashboard/FormDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import Select from "../../components/dashboard/Select";
import StatusBadge from "../../components/dashboard/StatusBadge";
import Table from "../../components/dashboard/Table";
import { api } from "../../services/api";
import { formatDate, formatMoney } from "../../utils/format";

const STATUSES = ["Pending", "Approved", "Declined"];
const NEW_ENTITY = "new";

function ApproveDialog({ request, entities, onApproved, onClose }) {
  const match = entities.find((entity) => entity.entity_name.toLowerCase() === request.city_name.toLowerCase());
  const [selected, setSelected] = useState(match ? String(match.entity_id) : NEW_ENTITY);
  const current = entities.find((entity) => String(entity.entity_id) === selected)?.current;

  async function approve() {
    const body = selected === NEW_ENTITY ? {} : { entity_id: Number(selected) };
    await api.post(`/api/plan-requests/${request.plan_request_id}/approve`, body);
    await onApproved();
  }

  return (
    <FormDialog title={`Approve ${request.city_name}?`} submitLabel="Approve request" onSubmit={approve} onClose={onClose}>
      <p className="text-sm">{request.plan_name} plan · {formatMoney(request.monthly_price)}/month</p>
      <Select
        label="Municipality" value={selected} onChange={(event) => setSelected(event.target.value)}
        options={[
          { value: NEW_ENTITY, label: `Create "${request.city_name}"` },
          ...entities.map((entity) => ({ value: String(entity.entity_id), label: entity.entity_name })),
        ]}
      />
      <p className="text-sm text-muted">
        {current
          ? `They already have a subscription (${current.plan_name}, ${current.subscription_status.toLowerCase()}). Cancel it before activating this one.`
          : "This starts a Pending subscription. Next, activate it and add an employee account so they can log in."}
      </p>
    </FormDialog>
  );
}

export default function PlanRequests() {
  const { data, reload } = useOutletContext();
  const { entities, planRequests } = data;
  const [status, setStatus] = useState("All");
  const [approving, setApproving] = useState(null);
  const [declining, setDeclining] = useState(null);

  const rows = (planRequests ?? [])
    .filter((item) => status === "All" || item.request_status === status)
    // Waiting requests first; the API already sorts newest first.
    .sort((a, b) => STATUSES.indexOf(a.request_status) - STATUSES.indexOf(b.request_status));

  async function decline() {
    await api.post(`/api/plan-requests/${declining.plan_request_id}/decline`, {});
    await reload();
  }

  return (
    <div>
      <PageHeader title="Plan requests" description="Cities that asked to start a plan from the For Cities page." />

      {!planRequests ? (
        <ErrorMessage message="Couldn't load plan requests. If this database is older, run database/migrations/005_create_plan_requests.sql." />
      ) : (
        <Card>
          <Select
            inline label="Status" value={status} onChange={(event) => setStatus(event.target.value)}
            options={[{ value: "All", label: "All statuses" }, ...STATUSES]}
          />
          <Table
            headers={["City", "Contact", "Plan", "Sent", "Status", "Actions"]}
            empty={status === "All" ? "No requests yet." : "No requests match this status."}
          >
            {rows.map((item) => (
              <tr key={item.plan_request_id} className="align-top">
                <td className="max-w-72">
                  <p className="font-medium">{item.city_name}</p>
                  {item.message && <p className="mt-1 whitespace-pre-line break-words text-muted">{item.message}</p>}
                </td>
                <td>
                  <p>{item.contact_name}</p>
                  <a href={`mailto:${item.contact_email}`} className="text-primary underline">{item.contact_email}</a>
                  {item.contact_phone && <p className="text-muted">{item.contact_phone}</p>}
                </td>
                <td>{item.plan_name}</td>
                <td className="whitespace-nowrap">{formatDate(item.created_at)}</td>
                <td><StatusBadge status={item.request_status} /></td>
                <td>
                  {item.request_status === "Pending" && (
                    <div className="flex gap-4">
                      <RowAction onClick={() => setApproving(item)}>Approve</RowAction>
                      <RowAction danger onClick={() => setDeclining(item)}>Decline</RowAction>
                    </div>
                  )}
                  {item.request_status === "Approved" && (
                    <Link to="/admin/subscriptions" className="font-semibold text-primary underline-offset-4 hover:underline">
                      View subscriptions
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      {approving && (
        <ApproveDialog request={approving} entities={entities} onApproved={reload} onClose={() => setApproving(null)} />
      )}
      {declining && (
        <FormDialog
          title={`Decline ${declining.city_name}?`} submitLabel="Decline request" danger
          onSubmit={decline} onClose={() => setDeclining(null)}
        >
          <p className="text-sm text-muted">Vigor doesn't notify them, so email {declining.contact_email} if you want to explain.</p>
        </FormDialog>
      )}
    </div>
  );
}
