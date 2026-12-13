import StatusBadge from "./StatusBadge";
import Table from "./Table";
import { billingPeriod, formatDate, formatMoney, isOverdue } from "../../utils/format";

// With renderAction (admins) it also shows which municipality each payment is for.
export default function PaymentTable({ payments, renderAction }) {
  return (
    <Table
      headers={[...(renderAction ? ["Municipality"] : []), "Billing period", "Amount", "Status", "Paid on", "Reference", ...(renderAction ? ["Actions"] : [])]}
      empty="No payments to show."
    >
      {payments.map((payment) => (
        <tr key={payment.payment_id}>
          {renderAction && (
            <td>
              <p className="font-medium">{payment.entity_name}</p>
              <p className="text-xs text-muted">{payment.plan_name}</p>
            </td>
          )}
          <td className="whitespace-nowrap">{billingPeriod(payment)}</td>
          <td className="font-medium">{formatMoney(payment.amount, payment.currency)}</td>
          <td><StatusBadge status={isOverdue(payment) ? "Overdue" : payment.payment_status} /></td>
          <td className="whitespace-nowrap">{formatDate(payment.payment_date)}</td>
          <td className="text-muted">{payment.transaction_reference ?? "—"}</td>
          {renderAction && <td><div className="flex gap-4">{renderAction(payment)}</div></td>}
        </tr>
      ))}
    </Table>
  );
}
