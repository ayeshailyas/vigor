import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import PageHeader from "../../components/dashboard/PageHeader";
import RevenueReport from "../../components/dashboard/RevenueReport";
import Select from "../../components/dashboard/Select";
import StatCard from "../../components/dashboard/StatCard";
import StatusBadge from "../../components/dashboard/StatusBadge";
import Table from "../../components/dashboard/Table";
import { formatMoney, isOverdue } from "../../utils/format";
import { isOnboarding, nextStep, onboardingSteps } from "../../utils/onboarding";
import { fiscalPeriod, fiscalYears, quarterMonths, revenueByQuarter } from "../../utils/revenue";

const sum = (items, key) => items.reduce((total, item) => total + Number(item[key]), 0);

function attentionItems({ entities, payments, planRequests }) {
  const onboarding = entities.filter((entity) => isOnboarding(entity, payments));
  return [
    ...(planRequests ?? []).filter((item) => item.request_status === "Pending").map((item) => ({
      id: `plan-request-${item.plan_request_id}`,
      status: "New",
      text: `${item.city_name} wants to start the ${item.plan_name} plan`,
      to: "/admin/onboarding",
    })),
    ...payments.filter((payment) => isOverdue(payment) || payment.payment_status === "Failed").map((payment) => ({
      id: `payment-${payment.payment_id}`,
      status: isOverdue(payment) ? "Overdue" : "Failed",
      text: `${payment.entity_name}: ${formatMoney(payment.amount, payment.currency)} payment`,
      to: "/admin/billing",
    })),
    ...onboarding.map((entity) => {
      const next = nextStep(onboardingSteps(entity, payments));
      return {
        id: `onboarding-${entity.entity_id}`,
        status: "Setting up",
        text: `${entity.entity_name}: ${next.waiting ? "waiting on the city for" : "next step is"} "${next.label}"`,
        to: "/admin/onboarding",
      };
    }),
    ...entities
      .filter((entity) => !onboarding.includes(entity) && entity.current?.subscription_status !== "Active")
      .map((entity) => ({
        id: `entity-${entity.entity_id}`,
        status: entity.current?.subscription_status ?? "Inactive",
        text: `${entity.entity_name} has no active subscription`,
        to: "/admin/billing",
      })),
  ];
}

export default function Dashboard() {
  const { data } = useOutletContext();
  const { entities, payments, subscriptions } = data;
  const now = fiscalPeriod(new Date());
  const [year, setYear] = useState(now.year);

  const active = subscriptions.filter((item) => item.subscription_status === "Active");
  const thisYear = revenueByQuarter(payments, now.year);
  const quarters = revenueByQuarter(payments, year);
  const attention = attentionItems(data);

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" description="What Vigor is earning, and what needs someone on the team." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Monthly revenue" value={formatMoney(sum(active, "monthly_price"))} note="Expected from active subscriptions" to="/admin/billing" />
        <StatCard label="Active subscriptions" value={active.length} note={`Of ${entities.length} municipalities`} to="/admin/billing" />
        <StatCard label="This quarter" value={formatMoney(thisYear[now.quarter - 1].total)} note={`Collected in Q${now.quarter}, ${quarterMonths(now.quarter)}`} />
        <StatCard label="This fiscal year" value={formatMoney(sum(thisYear, "total"))} note={`Collected so far in FY ${now.year}`} />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-primary">Revenue by quarter</h2>
          <Select
            inline label="Fiscal year" value={String(year)} onChange={(event) => setYear(Number(event.target.value))}
            options={fiscalYears(payments).map(String)}
          />
        </div>
        <Table headers={["Quarter", "Months", "Payments", "Collected"]}>
          {quarters.map(({ quarter, count, total }) => {
            const isCurrent = year === now.year && quarter === now.quarter;
            const isFuture = year === now.year && quarter > now.quarter;
            return (
              <tr key={quarter}>
                <td className="font-medium">
                  Q{quarter}{isCurrent && <span className="font-normal text-muted"> (so far)</span>}
                </td>
                <td>{quarterMonths(quarter)}</td>
                <td>{isFuture ? "—" : count}</td>
                <td className="font-medium">{isFuture ? "—" : formatMoney(total)}</td>
              </tr>
            );
          })}
          <tr className="font-bold">
            <td colSpan={2}>FY {year} total</td>
            <td>{sum(quarters, "count")}</td>
            <td>{formatMoney(sum(quarters, "total"))}</td>
          </tr>
        </Table>
        <p className="mt-2 text-xs text-muted">Counts payments marked paid, by the date the money arrived. Refunded payments are left out.</p>
      </Card>

      <RevenueReport payments={payments} />

      <Card>
        <h2 className="text-xl font-bold text-primary">Needs attention</h2>
        {attention.length === 0 ? (
          <p className="mt-4 text-muted">Nothing right now.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border text-sm">
            {attention.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="w-32"><StatusBadge status={item.status} /></span>
                <span className="flex-1">{item.text}</span>
                <Link to={item.to} className="font-semibold text-primary underline-offset-4 hover:underline">
                  View<span className="sr-only"> {item.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
