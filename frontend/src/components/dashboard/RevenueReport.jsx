import { useState } from "react";
import Card from "../Card";
import Input from "../Input";
import ExportButton from "./ExportButton";
import Select from "./Select";
import Table from "./Table";
import { formatDate, formatMoney } from "../../utils/format";
import { revenueSheets } from "../../utils/reports";
import { REPORT_PERIODS, periodRange, revenueReport } from "../../utils/revenue";

// Money collected from each municipality between two dates.
export default function RevenueReport({ payments }) {
  const [period, setPeriod] = useState("This fiscal year");
  const [range, setRange] = useState(() => periodRange("This fiscal year"));

  function changePeriod(event) {
    const next = event.target.value;
    setPeriod(next);
    // Custom starts from the dates already showing.
    if (next !== "Custom") setRange(periodRange(next));
  }

  const { from, to } = range;
  const error = from && to && from > to ? "The end date is before the start date." : "";
  const isReady = from && to && !error;
  const report = isReady ? revenueReport(payments, from, to) : null;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-primary">Revenue report</h2>
        <div className="flex flex-wrap items-center gap-4">
          <Select inline label="Period" value={period} onChange={changePeriod} options={[...REPORT_PERIODS, "Custom"]} />
          <ExportButton name="revenue" dates={`${from}-to-${to}`} getSheets={() => revenueSheets(report)} disabled={!report?.count} />
        </div>
      </div>

      {period === "Custom" && (
        <div className="mt-4 grid max-w-lg gap-4 sm:grid-cols-2">
          <Input label="From" type="date" value={from} onChange={(event) => setRange({ from: event.target.value, to })} />
          <Input label="To" type="date" value={to} error={error} onChange={(event) => setRange({ from, to: event.target.value })} />
        </div>
      )}

      {!isReady && !error && <p className="mt-4 text-muted">Choose both dates.</p>}
      {report && (
        <>
          <p className="mt-2 text-sm text-muted">Collected {formatDate(from)} to {formatDate(to)}</p>
          {report.count === 0 ? (
            <p className="mt-4 text-muted">No money was collected in this period.</p>
          ) : (
            <Table headers={["Municipality", "Payments", "Collected"]}>
              {report.cities.map(({ id, name, count, total }) => (
                <tr key={id}>
                  <td className="font-medium">{name}</td>
                  <td>{count}</td>
                  <td className="font-medium">{formatMoney(total)}</td>
                </tr>
              ))}
              <tr className="font-bold">
                <td>Total</td>
                <td>{report.count}</td>
                <td>{formatMoney(report.total)}</td>
              </tr>
            </Table>
          )}
          {report.count > 0 && <p className="mt-2 text-xs text-muted">The Excel file also has totals by month and every payment.</p>}
        </>
      )}
    </Card>
  );
}
