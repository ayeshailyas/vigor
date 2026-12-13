import { useState } from "react";
import { Circle, CircleCheck } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import ErrorMessage from "../../components/ErrorMessage";
import AddAccountDialog from "../../components/dashboard/AddAccountDialog";
import { NewChargeDialog, NewSubscriptionDialog, PaymentDialog } from "../../components/dashboard/BillingDialogs";
import FormDialog from "../../components/dashboard/FormDialog";
import GymDialog from "../../components/dashboard/GymDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import Select from "../../components/dashboard/Select";
import StatusBadge from "../../components/dashboard/StatusBadge";
import Table from "../../components/dashboard/Table";
import TemporaryPasswordDialog from "../../components/dashboard/TemporaryPasswordDialog";
import { api } from "../../services/api";
import { daysSince, formatDate, formatMoney } from "../../utils/format";
import { isOnboarding, nextStep, onboardingSteps } from "../../utils/onboarding";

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
          ? `They already have the ${current.plan_name} plan (${current.subscription_status.toLowerCase()}). Cancel it on the Billing page before this one's first payment.`
          : "This adds a pending subscription and moves them to Setting up, where you bill them and create their first manager."}
      </p>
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

function SectionHeading({ title, count, children }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-bold text-primary">
        {title}{count > 0 && <span className="ml-2 text-base font-medium text-muted">{count}</span>}
      </h2>
      <p className="mt-1 text-sm text-muted">{children}</p>
    </div>
  );
}

function RequestCard({ request, onApprove, onDecline }) {
  const days = daysSince(request.created_at);
  return (
    <Card className="flex min-w-0 flex-col">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-bold text-primary wrap-anywhere">{request.city_name}</h3>
        <span className="whitespace-nowrap text-sm text-muted">
          {days === 0 ? "Today" : `${days} ${days === 1 ? "day" : "days"} ago`}
        </span>
      </div>
      <p className="mb-2 mt-1 text-sm font-medium">{request.plan_name} plan · {formatMoney(request.monthly_price)}/month</p>
      <Contact name={request.contact_name} email={request.contact_email} phone={request.contact_phone} />
      {request.message && (
        <p className="mt-3 whitespace-pre-line rounded-lg bg-background p-3 text-sm wrap-anywhere">{request.message}</p>
      )}
      <div className="mt-auto flex gap-3 pt-5">
        <Button onClick={onApprove} aria-label={`Approve ${request.city_name}`}>Approve</Button>
        <Button variant="outline" onClick={onDecline} aria-label={`Decline ${request.city_name}`}>Decline</Button>
      </div>
    </Card>
  );
}

function SetupCard({ entity, request, payments, onAction }) {
  const steps = onboardingSteps(entity, payments);
  const done = steps.filter((step) => step.done).length;
  const next = nextStep(steps);
  const open = (step) => onAction({ type: step.action, entity, step });

  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-primary">{entity.entity_name}</h3>
          <Contact
            name={request?.contact_name} email={request?.contact_email ?? entity.contact_email}
            phone={request?.contact_phone ?? entity.contact_phone}
          />
        </div>
        <div className="w-full sm:w-44">
          <p className="text-sm text-muted sm:text-right">{done} of {steps.length} steps done</p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-border" aria-hidden="true">
            <div className="h-full rounded-full bg-success" style={{ width: `${(done / steps.length) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-green-50 p-4">
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">{next.waiting ? "Waiting on the city" : "Next step"}</p>
          <p className="mt-0.5 font-semibold">{next.label}</p>
          {next.note && <p className="text-sm text-muted">{next.note}</p>}
        </div>
        <Button variant={next.waiting ? "outline" : "primary"} onClick={() => open(next)} aria-label={`${next.actionLabel} for ${entity.entity_name}`}>
          {next.actionLabel}
        </Button>
      </div>

      <ol className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
        {steps.map((step) => {
          const Icon = step.done ? CircleCheck : Circle;
          return (
            <li key={step.label} className="flex items-start gap-2">
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${step.done ? "text-success" : "text-muted"}`} aria-hidden="true" />
              <div className="min-w-0">
                <p className={step.done ? "text-muted" : "font-medium"}>
                  {step.label}{step.done && <span className="sr-only"> (done)</span>}
                </p>
                {step.done && step.note && <p className="text-xs text-muted">{step.note}</p>}
                {/* Steps that don't have to wait for the next one. */}
                {!step.done && step !== next && step.action && (
                  <RowAction onClick={() => open(step)} aria-label={`${step.actionLabel} for ${entity.entity_name}`}>{step.actionLabel}</RowAction>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

export default function Onboarding() {
  const { data, reload } = useOutletContext();
  const { entities, payments, planRequests, plans } = data;
  // The open setup dialog: { type, entity, step }, from onboardingSteps().
  const [setup, setSetup] = useState(null);
  const [issued, setIssued] = useState(null);
  const settingUp = entities.filter((entity) => isOnboarding(entity, payments));
  const closeSetup = () => setSetup(null);
  const [approving, setApproving] = useState(null);
  const [declining, setDeclining] = useState(null);

  const requests = planRequests ?? [];
  // The API sorts newest first; the longest wait should be answered first.
  const waiting = requests.filter((item) => item.request_status === "Pending").reverse();
  const answered = requests.filter((item) => item.request_status !== "Pending");
  const requestFor = (entity) => requests.find(
    (item) => item.request_status === "Approved" && item.entity_id === entity.entity_id,
  );

  async function decline() {
    await api.post(`/api/plan-requests/${declining.plan_request_id}/decline`, {});
    await reload();
  }

  async function showPassword(result) {
    setIssued(result);
    await reload();
  }

  async function resetPassword() {
    await showPassword(await api.post(`/api/users/${setup.step.account.user_id}/reset-password`));
  }

  // The person who sent the request is usually the city's first manager.
  function managerDefaults(entity) {
    const request = requestFor(entity);
    const [first_name, ...rest] = (request?.contact_name ?? "").split(/\s+/);
    return { first_name, last_name: rest.join(" "), email: request?.contact_email, is_manager: true };
  }

  return (
    <div>
      <PageHeader title="Onboarding" description="Answer new requests, then get each city paid up, logged in, and on the map." />

      <section className="mb-10">
        <SectionHeading title="New requests" count={waiting.length}>Cities that asked to start a plan from the For Cities page.</SectionHeading>
        {!planRequests && (
          <ErrorMessage message="Couldn't load plan requests. If this database is older, run database/migrations/005_create_plan_requests.sql." />
        )}
        {planRequests && waiting.length === 0 && <Card><p className="text-muted">No requests waiting for an answer.</p></Card>}
        <div className="grid gap-4 lg:grid-cols-2">
          {waiting.map((item) => (
            <RequestCard key={item.plan_request_id} request={item} onApprove={() => setApproving(item)} onDecline={() => setDeclining(item)} />
          ))}
        </div>
      </section>

      <section className="mb-10">
        <SectionHeading title="Setting up" count={settingUp.length}>
          Employees can use their dashboard once the subscription is active. Vigor doesn't send email, so contact the city yourself.
        </SectionHeading>
        {settingUp.length === 0 && <Card><p className="text-muted">No cities are being set up right now.</p></Card>}
        <div className="grid gap-4">
          {settingUp.map((entity) => (
            <SetupCard key={entity.entity_id} entity={entity} request={requestFor(entity)} payments={payments} onAction={setSetup} />
          ))}
        </div>
      </section>

      {answered.length > 0 && (
        <details>
          <summary className="cursor-pointer font-semibold text-primary">Past requests ({answered.length})</summary>
          <Card className="mt-4">
            <Table headers={["City", "Contact", "Plan", "Sent", "Answer"]}>
              {answered.map((item) => (
                <tr key={item.plan_request_id} className="align-top">
                  <td className="font-medium">{item.city_name}</td>
                  <td><Contact name={item.contact_name} email={item.contact_email} /></td>
                  <td>{item.plan_name}</td>
                  <td className="whitespace-nowrap">{formatDate(item.created_at)}</td>
                  <td><StatusBadge status={item.request_status} /></td>
                </tr>
              ))}
            </Table>
          </Card>
        </details>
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

      {setup?.type === "subscribe" && (
        <NewSubscriptionDialog entity={setup.entity} plans={plans.filter((plan) => plan.is_active)} onSaved={reload} onClose={closeSetup} />
      )}
      {setup?.type === "charge" && (
        <NewChargeDialog subscription={setup.entity.current} onSaved={reload} onClose={closeSetup} />
      )}
      {setup?.type === "pay" && (
        <PaymentDialog payment={setup.step.payment} status="Successful" onSaved={reload} onClose={closeSetup} />
      )}
      {setup?.type === "manager" && (
        <AddAccountDialog
          noun="manager" path={`/api/municipal-entities/${setup.entity.entity_id}/staff`} canHaveManagers
          defaults={managerDefaults(setup.entity)} onAdded={showPassword} onClose={closeSetup}
        />
      )}
      {setup?.type === "gym" && <GymDialog entity={setup.entity} onSaved={reload} onClose={closeSetup} />}
      {setup?.type === "reset" && (
        <FormDialog title={`Reset ${setup.step.account.first_name}'s password?`} submitLabel="Reset password" onSubmit={resetPassword} onClose={closeSetup}>
          <p className="text-sm text-muted">Their current temporary password stops working, and you'll get a new one to share with them.</p>
        </FormDialog>
      )}
      {issued && (
        <TemporaryPasswordDialog user={issued.user} password={issued.temporary_password} onClose={() => setIssued(null)} />
      )}
    </div>
  );
}
