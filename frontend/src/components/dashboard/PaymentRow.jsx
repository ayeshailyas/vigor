import StatusBadge from "./StatusBadge";
import { paymentStatus } from "../../utils/billing";
import { billingPeriod, formatDate, formatMoney } from "../../utils/format";

// A past payment, as a row in a ListSection.
export default function PaymentRow({ payment, children }) {
  const status = paymentStatus(payment);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1 px-5 py-3 text-sm md:grid-cols-[minmax(0,4fr)_minmax(0,4fr)_7rem_3rem] md:items-center">
      <div>
        <h3 className="font-semibold text-primary wrap-anywhere">{payment.entity_name}</h3>
        <p>{billingPeriod(payment)}</p>
      </div>
      <div className="col-start-1 text-muted md:col-start-auto">
        {payment.payment_date && <p>Paid {formatDate(payment.payment_date)}</p>}
        {payment.transaction_reference && <p className="wrap-anywhere">{payment.transaction_reference}</p>}
      </div>
      <div className="col-start-2 row-start-1 text-right md:col-start-auto md:row-start-auto">
        <p className="font-semibold">{formatMoney(payment.amount, payment.currency)}</p>
        {status !== "Paid" && <StatusBadge status={status} />}
      </div>
      <div className="col-start-2 row-start-2 self-end text-right md:col-start-auto md:row-start-auto md:self-auto">{children}</div>
    </li>
  );
}
