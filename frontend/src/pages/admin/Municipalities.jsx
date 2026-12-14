import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import Input from "../../components/Input";
import ExportButton from "../../components/dashboard/ExportButton";
import ListSection from "../../components/dashboard/ListSection";
import PageHeader from "../../components/dashboard/PageHeader";
import StatusBadge from "../../components/dashboard/StatusBadge";
import { isDueSoon, paidUntil, shownSubscription } from "../../utils/billing";
import { gymUsage } from "../../utils/plans";
import { municipalitySheets } from "../../utils/reports";

const personText = (person) => `${person.first_name} ${person.last_name} ${person.email}`.toLowerCase();

// `people` are the staff a search found.
function MunicipalityRow({ entity, people }) {
  const subscription = shownSubscription(entity);
  const staff = entity.staff.filter((account) => account.is_active).length;

  return (
    <li>
      <Link to={`/admin/municipalities/${entity.entity_id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-green-50">
        <div className="grid min-w-0 flex-1 gap-x-6 gap-y-1 text-sm md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)] md:items-center">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="text-base font-semibold text-primary wrap-anywhere">{entity.entity_name}</h3>
            {isDueSoon(subscription) && <StatusBadge status="Due soon" />}
            {subscription?.subscription_status === "Cancelled" && <StatusBadge status="Cancelled" />}
          </div>
          <div>
            {subscription ? (
              <>
                <p>{subscription.plan_name} plan</p>
                <p className="text-muted">{paidUntil(subscription)}</p>
              </>
            ) : <p className="text-muted">No subscription</p>}
          </div>
          <div className="flex flex-wrap gap-x-4 text-muted md:block">
            <p>{gymUsage(entity.gyms, entity.current?.max_gyms).text}</p>
            <p>{staff} staff</p>
          </div>
          {people.length > 0 && (
            <p className="wrap-anywhere md:col-span-3">{people.map((person) => `${person.first_name} ${person.last_name} (${person.email})`).join(", ")}</p>
          )}
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
      </Link>
    </li>
  );
}

// Which list a city belongs in. One that cancelled stays active until its paid time is over.
function groupOf(entity) {
  if (entity.current?.is_open) return "active";
  if (entity.current?.subscription_status === "Pending") return "pending";
  return shownSubscription(entity) ? "ended" : "none";
}

const groups = [
  {
    id: "active",
    title: "Active",
    description: "They've paid for today, so staff can use their dashboard.",
    empty: "No municipality has an active subscription.",
  },
  {
    id: "pending",
    title: "Pending",
    description: "They haven't made their first payment, so their dashboard isn't open yet.",
    empty: "No one is waiting to start.",
  },
  {
    id: "ended",
    title: "Ended",
    description: "Their paid time has ended, so staff can't use their dashboard.",
    empty: "No subscriptions have ended.",
  },
  {
    id: "none",
    title: "No subscription",
    description: "They've never had a paid subscription.",
    isHiddenWhenEmpty: true,
  },
];

export default function Municipalities() {
  const { data } = useOutletContext();
  const { entities } = data;

  const [text, setText] = useState("");
  const search = text.trim().toLowerCase();

  const found = entities
    .map((entity) => ({ entity, people: search ? entity.staff.filter((person) => personText(person).includes(search)) : [] }))
    .filter(({ entity, people }) => people.length > 0 || `${entity.entity_name} ${entity.contact_email ?? ""}`.toLowerCase().includes(search));
  const sections = groups
    .map((group) => ({ ...group, items: found.filter(({ entity }) => groupOf(entity) === group.id) }))
    .filter((group) => group.items.length > 0 || (!search && !group.isHiddenWhenEmpty));

  return (
    <div>
      <PageHeader title="Municipalities" description="Choose one to edit its contact details and staff accounts. New cities are added in Onboarding.">
        <ExportButton name="municipalities" getSheets={() => municipalitySheets(entities)} />
      </PageHeader>

      <div className="mb-8 max-w-md">
        <Input
          label="Find a city or person" type="search" value={text} onChange={(event) => setText(event.target.value)}
          placeholder="City, or staff name or email"
        />
      </div>

      {found.length === 0 && <p className="text-muted">{search ? "No cities or staff match your search." : "No municipalities yet."}</p>}
      <div className="space-y-10">
        {sections.map(({ id, title, description, empty, items }) => (
          <ListSection key={id} title={title} description={description} empty={empty}>
            {items.map(({ entity, people }) => <MunicipalityRow key={entity.entity_id} entity={entity} people={people} />)}
          </ListSection>
        ))}
      </div>
    </div>
  );
}
