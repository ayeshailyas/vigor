import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import ErrorMessage from "../../components/ErrorMessage";
import Input from "../../components/Input";
import AddAccountDialog from "../../components/dashboard/AddAccountDialog";
import { CancelSubscriptionDialog, RecordPaymentDialog } from "../../components/dashboard/BillingDialogs";
import FormDialog from "../../components/dashboard/FormDialog";
import ListSection from "../../components/dashboard/ListSection";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import Select from "../../components/dashboard/Select";
import StatusBadge from "../../components/dashboard/StatusBadge";
import TemporaryPasswordDialog from "../../components/dashboard/TemporaryPasswordDialog";
import { api } from "../../services/api";
import { canStart, nextInvoice } from "../../utils/billing";
import { daysSince, formatDate, formatMoney, parseDate } from "../../utils/format";

const NEW_ENTITY = "new";

// Adds a city that got in touch some other way. It joins the new requests, to be approved like the rest.
function AddCityDialog({ plans, onAdded, onClose }) {
  async function add({ plan, ...fields }) {
    await api.post("/api/plan-requests", { ...fields, plan_id: Number(plan) });
    await onAdded();
  }

  return (
    <FormDialog title="Add a city" submitLabel="Add city" onSubmit={add} onClose={onClose}>
      <Input label="City or department" name="city_name" maxLength={150} required />
      <Select
        label="Plan" name="plan"
        options={plans.map((plan) => ({ value: String(plan.plan_id), label: `${plan.plan_name} · ${formatMoney(plan.monthly_price)}/month` }))}
      />
      <Input label="Contact name" name="contact_name" maxLength={200} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Contact email" name="contact_email" type="email" maxLength={255} required />
        <Input label="Contact phone (optional)" name="contact_phone" type="tel" maxLength={30} />
      </div>
      <p className="text-sm text-muted">It's added to New requests, where you approve it.</p>
    </FormDialog>
  );
}

const hasManager = (entity) => Boolean(entity?.staff.some((account) => account.is_active && account.is_manager));

// Sets a city up in one go: its record, subscription, first invoice, and first manager.
function ApproveDialog({ request, entities, payments, onApproved, onClose }) {
  const match = entities.find((entity) => entity.entity_name.toLowerCase() === request.city_name.toLowerCase());
  const [selected, setSelected] = useState(match && canStart(match, payments) ? String(match.entity_id) : NEW_ENTITY);
  const entity = entities.find((item) => String(item.entity_id) === selected);
  const [firstName, ...lastNames] = request.contact_name.split(/\s+/);

  async function approve({ first_name, last_name, email }) {
    const body = {};
    if (entity) body.entity_id = entity.entity_id;
    if (!hasManager(entity)) body.manager = { first_name, last_name, email };
    const { manager } = await api.post(`/api/plan-requests/${request.plan_request_id}/approve`, body);
    await onApproved(manager);
  }

  return (
    <FormDialog title={`Approve ${request.city_name}?`} submitLabel="Approve request" onSubmit={approve} onClose={onClose}>
      <p className="text-sm">{request.plan_name} plan · {formatMoney(request.monthly_price)}/month</p>
      {match && !canStart(match, payments) && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
          {match.entity_name} already has a subscription. To change its plan, decline this and use the Billing page.
        </p>
      )}
      <Select
        label="Municipality" value={selected} onChange={(event) => setSelected(event.target.value)}
        options={[
          { value: NEW_ENTITY, label: `Create "${request.city_name}"` },
          ...entities.filter((item) => canStart(item, payments)).map((item) => ({ value: String(item.entity_id), label: `${item.entity_name} (returning)` })),
        ]}
      />
      {hasManager(entity) ? (
        <p className="text-sm text-muted">Their managers keep their logins. This creates a new first invoice.</p>
      ) : (
        <>
          <fieldset className="grid gap-4">
            <legend className="mb-3 font-semibold">First manager</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="First name" name="first_name" defaultValue={firstName} autoComplete="off" maxLength={100} required />
              <Input label="Last name" name="last_name" defaultValue={lastNames.join(" ")} autoComplete="off" maxLength={100} required />
            </div>
            <Input label="Email" name="email" type="email" defaultValue={request.contact_email} autoComplete="off" maxLength={255} required />
          </fieldset>
          <p className="text-sm text-muted">This creates their first invoice and a login. You'll get a temporary password to share with them.</p>
        </>
      )}
    </FormDialog>
  );
}

// Opens the admin's own email app. Vigor doesn't send any email itself.
function emailLink(email, name) {
  const body = `Hi${name ? ` ${name}` : ""},\n\n`;
  return `mailto:${email}?subject=${encodeURIComponent("Setting up Vigor")}&body=${encodeURIComponent(body)}`;
}

function Contact({ name, email, phone }) {
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
      {name && <span>{name}</span>}
      {email && <a href={emailLink(email, name)} className="text-primary underline wrap-anywhere">{email}</a>}
      {phone && <span>{phone}</span>}
    </p>
  );
}

// Columns line up from row to row, so the last one has a fixed width.
const rowLayout = "grid gap-x-8 gap-y-3 px-5 py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_13rem]";

function RequestRow({ request, onApprove, onDecline }) {
  const days = daysSince(request.created_at);
  return (
    <li className={rowLayout}>
      <div className="text-sm">
        <h3 className="text-base font-semibold text-primary wrap-anywhere">{request.city_name}</h3>
        <p>{request.plan_name} plan · {formatMoney(request.monthly_price)}/month</p>
        <p className="text-muted">{days === 0 ? "Sent today" : `Sent ${days} ${days === 1 ? "day" : "days"} ago`}</p>
      </div>
      <div>
        <Contact name={request.contact_name} email={request.contact_email} phone={request.contact_phone} />
        {request.message && <p className="mt-1 whitespace-pre-line text-sm wrap-anywhere">{request.message}</p>}
      </div>
      <div className="flex items-start gap-3 md:justify-end">
        <Button onClick={onApprove} aria-label={`Approve ${request.city_name}`}>Approve</Button>
        <Button variant="outline" onClick={onDecline} aria-label={`Decline ${request.city_name}`}>Decline</Button>
      </div>
    </li>
  );
}

// What a new city's managers still have to do before they can use their dashboard.
function ManagerStatus({ entity, onAdd, onReset }) {
  const managers = entity.staff.filter((account) => account.is_active && account.is_manager);
  const manager = managers.find((account) => !account.must_change_password) ?? managers[0];
  if (!manager) {
    return <p>No manager yet. <RowAction onClick={onAdd} aria-label={`Add a manager for ${entity.entity_name}`}>Add manager</RowAction></p>;
  }
  const name = `${manager.first_name} ${manager.last_name}`;
  if (!manager.must_change_password) return <p>{name} has logged in.</p>;
  const expires = manager.temp_password_expires_at;
  return (
    <p>
      {name} hasn't logged in.{" "}
      {parseDate(expires) < new Date() ? "Their temporary password has expired." : `Their temporary password works until ${formatDate(expires)}.`}{" "}
      <RowAction onClick={() => onReset(manager)} aria-label={`Reset ${name}'s password`}>Reset password</RowAction>
    </p>
  );
}

function WaitingRow({ entity, request, invoice, onAction }) {
  return (
    <li className={rowLayout}>
      <div className="text-sm">
        <h3 className="text-base font-semibold text-primary wrap-anywhere">{entity.entity_name}</h3>
        <p>{entity.current.plan_name} plan</p>
        <p className="text-muted">First payment: {formatMoney(invoice?.amount ?? entity.current.monthly_price)}</p>
      </div>
      <div className="text-sm">
        <Contact
          name={request?.contact_name} email={request?.contact_email ?? entity.contact_email}
          phone={request?.contact_phone ?? entity.contact_phone}
        />
        <div className="mt-1">
          <ManagerStatus
            entity={entity} onAdd={() => onAction({ type: "manager", entity })}
            onReset={(account) => onAction({ type: "reset", entity, account })}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 md:flex-col md:items-end">
        {invoice && <Button onClick={() => onAction({ type: "pay", entity, invoice })} aria-label={`Record payment for ${entity.entity_name}`}>Record payment</Button>}
        <RowAction danger onClick={() => onAction({ type: "cancel", entity })} aria-label={`Cancel setup for ${entity.entity_name}`}>Cancel setup</RowAction>
      </div>
    </li>
  );
}

export default function Onboarding() {
  const { data, reload } = useOutletContext();
  const { entities, payments, planRequests, plans } = data;
  // The open dialog: { type, ... }.
  const [dialog, setDialog] = useState(null);
  const [issued, setIssued] = useState(null);
  const close = () => setDialog(null);

  const requests = planRequests ?? [];
  // The API sorts newest first; the longest wait should be answered first.
  const waiting = requests.filter((item) => item.request_status === "Pending").reverse();
  const answered = requests.filter((item) => item.request_status !== "Pending");
  const unpaid = entities.filter((entity) => entity.current?.subscription_status === "Pending");
  const requestFor = (entity) => requests.find(
    (item) => item.request_status === "Approved" && item.entity_id === entity.entity_id,
  );

  async function decline() {
    await api.post(`/api/plan-requests/${dialog.request.plan_request_id}/decline`, {});
    await reload();
  }

  async function showPassword(result) {
    if (result) setIssued(result);
    await reload();
  }

  async function resetPassword() {
    await showPassword(await api.post(`/api/users/${dialog.account.user_id}/reset-password`));
  }

  // The person who sent the request is usually the city's first manager.
  function managerDefaults(entity) {
    const request = requestFor(entity);
    const [first_name, ...rest] = (request?.contact_name ?? "").split(/\s+/);
    return { first_name, last_name: rest.join(" "), email: request?.contact_email, is_manager: true };
  }

  return (
    <div>
      <PageHeader title="Onboarding" description="Approve a city, send it the invoice and login, then record its first payment.">
        {planRequests && <Button variant="outline" onClick={() => setDialog({ type: "add" })}>Add a city</Button>}
      </PageHeader>

      <div className="mb-10 space-y-10">
        {planRequests ? (
          <ListSection
            title="New requests" description="Cities that asked to start a plan from the For Cities page."
            empty="No requests waiting for an answer."
          >
            {waiting.map((item) => (
              <RequestRow
                key={item.plan_request_id} request={item}
                onApprove={() => setDialog({ type: "approve", request: item })} onDecline={() => setDialog({ type: "decline", request: item })}
              />
            ))}
          </ListSection>
        ) : (
          <ErrorMessage message="Couldn't load plan requests. If this database is older, run database/migrations/005_create_plan_requests.sql." />
        )}

        <ListSection
          title="Waiting for payment" empty="No cities are waiting to start."
          description="Their dashboard opens when you record the first payment. Vigor doesn't send email, so contact the city yourself."
        >
          {unpaid.map((entity) => (
            <WaitingRow
              key={entity.entity_id} entity={entity} request={requestFor(entity)}
              invoice={nextInvoice(entity.current, payments)} onAction={setDialog}
            />
          ))}
        </ListSection>
      </div>

      {answered.length > 0 && (
        <details>
          <summary className="cursor-pointer font-semibold text-primary">Past requests ({answered.length})</summary>
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-surface shadow-sm">
            {answered.map((item) => (
              <li key={item.plan_request_id} className={rowLayout}>
                <div className="text-sm">
                  <h3 className="font-semibold text-primary wrap-anywhere">{item.city_name}</h3>
                  <p>{item.plan_name} plan</p>
                </div>
                <Contact name={item.contact_name} email={item.contact_email} />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm md:justify-end">
                  <span className="text-muted">Sent {formatDate(item.created_at)}</span>
                  <StatusBadge status={item.request_status} />
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}

      {dialog?.type === "add" && <AddCityDialog plans={plans.filter((plan) => plan.is_active)} onAdded={reload} onClose={close} />}
      {dialog?.type === "approve" && (
        <ApproveDialog request={dialog.request} entities={entities} payments={payments} onApproved={showPassword} onClose={close} />
      )}
      {dialog?.type === "decline" && (
        <FormDialog title={`Decline ${dialog.request.city_name}?`} submitLabel="Decline request" danger onSubmit={decline} onClose={close}>
          <p className="text-sm text-muted">Vigor doesn't notify them, so email {dialog.request.contact_email} if you want to explain.</p>
        </FormDialog>
      )}
      {dialog?.type === "pay" && (
        <RecordPaymentDialog subscription={dialog.entity.current} invoice={dialog.invoice} onSaved={reload} onClose={close} />
      )}
      {dialog?.type === "cancel" && <CancelSubscriptionDialog subscription={dialog.entity.current} onSaved={reload} onClose={close} />}
      {dialog?.type === "manager" && (
        <AddAccountDialog
          noun="manager" path={`/api/municipal-entities/${dialog.entity.entity_id}/staff`} canHaveManagers
          defaults={managerDefaults(dialog.entity)} onAdded={showPassword} onClose={close}
        />
      )}
      {dialog?.type === "reset" && (
        <FormDialog title={`Reset ${dialog.account.first_name}'s password?`} submitLabel="Reset password" onSubmit={resetPassword} onClose={close}>
          <p className="text-sm text-muted">Their current temporary password stops working, and you'll get a new one to share with them.</p>
        </FormDialog>
      )}
      {issued && (
        <TemporaryPasswordDialog user={issued.user} password={issued.temporary_password} onClose={() => setIssued(null)} />
      )}
    </div>
  );
}
