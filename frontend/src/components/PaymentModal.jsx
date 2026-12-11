import { useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, CreditCard, Landmark, Lock, Smartphone, X } from "lucide-react";

// Demo checkout only: nothing here is sent anywhere. Swap in a real payment
// provider's hosted fields before taking actual payments.

const methods = [
  { id: "card", label: "Card", icon: CreditCard },
  { id: "wallet", label: "Mobile wallet", icon: Smartphone },
  { id: "bank", label: "US bank account", icon: Landmark },
];

const networks = [
  { id: "visa", label: "VISA", className: "bg-white text-blue-800 border border-border italic", test: /^4/ },
  { id: "mastercard", label: "MC", className: "bg-neutral-900 text-orange-400", test: /^(5[1-5]|2[2-7])/ },
  { id: "amex", label: "AMEX", className: "bg-sky-600 text-white", test: /^3[47]/ },
  { id: "discover", label: "DISC", className: "bg-white text-orange-500 border border-border", test: /^6/ },
];

const countries = ["United States", "Canada", "Mexico", "United Kingdom", "Other"];

function digits(value) {
  return value.replace(/\D/g, "");
}

function formatCardNumber(value) {
  return digits(value).slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value) {
  const raw = digits(value).slice(0, 4);
  return raw.length > 2 ? `${raw.slice(0, 2)} / ${raw.slice(2)}` : raw;
}

function passesLuhn(number) {
  let sum = 0;
  for (let i = 0; i < number.length; i += 1) {
    let digit = Number(number[number.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

function validate(method, form) {
  const errors = {};

  if (method === "card") {
    const number = digits(form.cardNumber);
    if (number.length < 15 || !passesLuhn(number)) errors.cardNumber = "Enter a valid card number.";

    const [month, year] = form.expiry.split(" / ").map(Number);
    const now = new Date();
    const currentYear = now.getFullYear() % 100;
    const expired = year < currentYear || (year === currentYear && month < now.getMonth() + 1);
    if (!month || month > 12 || !year || expired) errors.expiry = "Enter a valid expiry date.";

    if (!/^\d{3,4}$/.test(form.cvc)) errors.cvc = "Enter the 3 or 4 digit code.";
  }

  if (method === "bank") {
    if (!form.accountName.trim()) errors.accountName = "Enter the account holder's name.";
    if (!/^\d{9}$/.test(form.routing)) errors.routing = "Routing numbers are 9 digits.";
    if (!/^\d{4,17}$/.test(form.account)) errors.account = "Enter a valid account number.";
  }

  if (method !== "wallet" && form.country === "United States" && !/^\d{5}$/.test(form.zip)) {
    errors.zip = "Enter a 5 digit ZIP code.";
  }

  return errors;
}

function FieldError({ message }) {
  return message ? <p className="mt-1 text-sm text-danger">{message}</p> : null;
}

const fieldClass = "w-full bg-transparent px-4 py-3.5 text-base outline-none placeholder:text-muted/70";

export default function PaymentModal({ plan, billing, price, originalPrice, onClose, onSuccess }) {
  const [method, setMethod] = useState("card");
  const [form, setForm] = useState({
    cardNumber: "",
    expiry: "",
    cvc: "",
    accountName: "",
    routing: "",
    account: "",
    country: "United States",
    zip: "",
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");

  const isFree = price === 0;
  const period = billing === "yearly" ? "year" : "month";
  const network = networks.find((item) => item.test.test(digits(form.cardNumber)));

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", closeOnEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = isFree ? {} : validate(method, form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setStatus("processing");
    setTimeout(() => {
      setStatus("success");
      onSuccess();
    }, 1200);
  }

  const boxClass = (hasError) =>
    `overflow-hidden rounded-xl border bg-surface ${hasError ? "border-danger" : "border-border"} focus-within:ring-2 focus-within:ring-primary/40`;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-title"
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-t-2xl bg-surface p-6 shadow-2xl sm:rounded-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-ml-1 rounded-full p-1 text-muted hover:bg-background hover:text-text"
        >
          <X className="h-6 w-6" />
        </button>

        {status === "success" ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-16 w-16 text-success" strokeWidth={1.5} />
            <h2 className="mt-4 text-2xl font-bold">You're on {plan.name}!</h2>
            <p className="mt-2 text-muted">
              {isFree
                ? "Your plan has been switched to the free tier."
                : `We'll bill you $${price}/${period}. A receipt is on its way to your inbox.`}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-8 w-full rounded-xl bg-primary py-3.5 font-semibold text-white hover:bg-primary-hover"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <h2 id="payment-title" className="mt-4 text-2xl font-bold sm:text-3xl">
              {isFree ? "Switch to the free plan" : "Add your payment information"}
            </h2>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-background px-4 py-3 text-sm">
              <span>
                <strong className="font-semibold">Vigor {plan.name}</strong>
                <span className="text-muted"> · billed {billing}</span>
              </span>
              <span className="font-semibold">
                {!isFree && originalPrice > price && (
                  <span className="mr-2 font-normal text-muted line-through">${originalPrice}</span>
                )}
                {isFree ? "Free" : `$${price}/${period}`}
              </span>
            </div>

            {!isFree && (
              <>
                <div className="mt-6 grid grid-cols-3 gap-3" role="tablist" aria-label="Payment method">
                  {methods.map(({ id, label, icon: Icon }) => {
                    const selected = method === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => { setMethod(id); setErrors({}); }}
                        className={`flex flex-col items-start gap-2 rounded-xl border-2 px-3 py-3 text-left text-sm font-medium transition-colors ${
                          selected ? "border-primary text-primary" : "border-border text-text hover:border-muted/50"
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                        {label}
                      </button>
                    );
                  })}
                </div>

                {method === "card" && (
                  <fieldset className="mt-6">
                    <legend className="mb-2 text-sm font-medium text-muted">Card information</legend>
                    <div className={boxClass(errors.cardNumber || errors.expiry || errors.cvc)}>
                      <div className="flex items-center border-b border-border pr-3">
                        <input
                          className={fieldClass}
                          inputMode="numeric"
                          autoComplete="cc-number"
                          placeholder="Card number"
                          aria-label="Card number"
                          value={form.cardNumber}
                          onChange={(event) => update("cardNumber", formatCardNumber(event.target.value))}
                        />
                        <div className="flex shrink-0 gap-1">
                          {networks.map((item) => (
                            <span
                              key={item.id}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition-opacity ${item.className} ${
                                network && network.id !== item.id ? "opacity-25" : ""
                              }`}
                            >
                              {item.label}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-2">
                        <input
                          className={`${fieldClass} border-r border-border`}
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          placeholder="MM / YY"
                          aria-label="Expiry date"
                          value={form.expiry}
                          onChange={(event) => update("expiry", formatExpiry(event.target.value))}
                        />
                        <div className="flex items-center pr-3">
                          <input
                            className={fieldClass}
                            inputMode="numeric"
                            autoComplete="cc-csc"
                            placeholder="CVC"
                            aria-label="Security code"
                            value={form.cvc}
                            onChange={(event) => update("cvc", digits(event.target.value).slice(0, 4))}
                          />
                          <CreditCard className="h-5 w-5 shrink-0 text-muted/60" aria-hidden="true" />
                        </div>
                      </div>
                    </div>
                    <FieldError message={errors.cardNumber || errors.expiry || errors.cvc} />
                  </fieldset>
                )}

                {method === "wallet" && (
                  <div className="mt-6 rounded-xl border border-dashed border-border bg-background p-5 text-sm text-muted">
                    After you click subscribe, you'll confirm the payment in your phone's wallet app.
                  </div>
                )}

                {method === "bank" && (
                  <fieldset className="mt-6">
                    <legend className="mb-2 text-sm font-medium text-muted">Bank account</legend>
                    <div className={boxClass(errors.accountName || errors.routing || errors.account)}>
                      <input
                        className={`${fieldClass} border-b border-border`}
                        autoComplete="name"
                        placeholder="Account holder name"
                        aria-label="Account holder name"
                        value={form.accountName}
                        onChange={(event) => update("accountName", event.target.value)}
                      />
                      <div className="grid grid-cols-2">
                        <input
                          className={`${fieldClass} border-r border-border`}
                          inputMode="numeric"
                          placeholder="Routing number"
                          aria-label="Routing number"
                          value={form.routing}
                          onChange={(event) => update("routing", digits(event.target.value).slice(0, 9))}
                        />
                        <input
                          className={fieldClass}
                          inputMode="numeric"
                          placeholder="Account number"
                          aria-label="Account number"
                          value={form.account}
                          onChange={(event) => update("account", digits(event.target.value).slice(0, 17))}
                        />
                      </div>
                    </div>
                    <FieldError message={errors.accountName || errors.routing || errors.account} />
                  </fieldset>
                )}

                {method !== "wallet" && (
                  <fieldset className="mt-6">
                    <legend className="mb-2 text-sm font-medium text-muted">Billing address</legend>
                    <div className={boxClass(errors.zip)}>
                      <label className="relative block border-b border-border px-4 pb-2.5 pt-2">
                        <span className="text-xs text-muted">Country or region</span>
                        <select
                          className="block w-full appearance-none bg-transparent pr-8 text-base outline-none"
                          autoComplete="country-name"
                          value={form.country}
                          onChange={(event) => update("country", event.target.value)}
                        >
                          {countries.map((country) => <option key={country}>{country}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2" />
                      </label>
                      <input
                        className={fieldClass}
                        inputMode={form.country === "United States" ? "numeric" : "text"}
                        autoComplete="postal-code"
                        placeholder={form.country === "United States" ? "ZIP code" : "Postal code"}
                        aria-label="ZIP or postal code"
                        value={form.zip}
                        onChange={(event) => update("zip", event.target.value.slice(0, 10))}
                      />
                    </div>
                    <FieldError message={errors.zip} />
                  </fieldset>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={status === "processing"}
              className="relative mt-8 w-full rounded-xl bg-primary py-4 text-lg font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-70"
            >
              {status === "processing"
                ? "Processing…"
                : isFree ? "Confirm switch" : `Subscribe for $${price}/${period}`}
              {!isFree && <Lock className="absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 opacity-80" aria-hidden="true" />}
            </button>

            {!isFree && (
              <p className="mt-4 text-center text-xs text-muted">
                Demo checkout. No payment is processed. Cancel anytime from your account.
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
