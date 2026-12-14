import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import NeedsAttention from "../../components/dashboard/NeedsAttention";
import PageHeader from "../../components/dashboard/PageHeader";
import RevenueReport from "../../components/dashboard/RevenueReport";
import Select from "../../components/dashboard/Select";
import StatCard from "../../components/dashboard/StatCard";
import Table from "../../components/dashboard/Table";
import { formatMoney } from "../../utils/format";
import { fiscalPeriod, fiscalYears, quarterMonths, revenueByQuarter } from "../../utils/revenue";

const sum = (items, key) => items.reduce((total, item) => total + Number(item[key]), 0);

export default function Dashboard() {
  const { data, reload } = useOutletContext();
  const { entities, payments, subscriptions } = data;
  const now = fiscalPeriod(new Date());
  const [year, setYear] = useState(now.year);

  const renewing = subscriptions.filter((item) => item.subscription_status === "Active");
  const open = entities.filter((entity) => entity.current?.is_open);
  const thisYear = revenueByQuarter(payments, now.year);
  const quarters = revenueByQuarter(payments, year);

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" description="What needs doing, and what Vigor is earning." />

      <NeedsAttention data={data} reload={reload} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Monthly revenue" value={formatMoney(sum(renewing, "monthly_price"))} note="Expected from subscriptions that renew" to="/admin/billing" />
        <StatCard label="Active subscriptions" value={open.length} note={`Of ${entities.length} municipalities`} to="/admin/billing" />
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
        <Table headers={["Quarter", "Payments", "Collected"]}>
          {quarters.map(({ quarter, count, total }) => {
            const isCurrent = year === now.year && quarter === now.quarter;
            const isFuture = year === now.year && quarter > now.quarter;
            return (
              <tr key={quarter}>
                <td className="font-medium">
                  Q{quarter}{isCurrent && <span className="font-normal text-muted"> (so far)</span>}
                  <span className="block font-normal text-muted">{quarterMonths(quarter)}</span>
                </td>
                <td>{isFuture ? "—" : count}</td>
                <td className="font-medium">{isFuture ? "—" : formatMoney(total)}</td>
              </tr>
            );
          })}
          <tr className="font-bold">
            <td>FY {year} total</td>
            <td>{sum(quarters, "count")}</td>
            <td>{formatMoney(sum(quarters, "total"))}</td>
          </tr>
        </Table>
        <p className="mt-2 text-xs text-muted">Counts payments marked paid, by the date the money arrived.</p>
      </Card>

      <RevenueReport payments={payments} />
    </div>
  );
}
