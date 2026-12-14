import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, CreditCard, Wrench } from "lucide-react";
import Input from "../../components/Input";
import ErrorMessage from "../../components/ErrorMessage";
import LoadingSpinner from "../../components/LoadingSpinner";
import FormDialog from "../../components/dashboard/FormDialog";
import TextArea from "../../components/dashboard/TextArea";
import { siteInfo } from "../../data/siteInfo";
import { api } from "../../services/api";
import { formatMoney } from "../../utils/format";
import { gymLimit } from "../../utils/plans";
import { usePageTitle } from "../../utils/usePageTitle";

const benefits = [
  { icon: Wrench, title: "Fix problems faster", text: "Residents report broken equipment, and your staff track each repair until it's done." },
  { icon: ClipboardList, title: "Know what you have", text: "Keep one list of the equipment at every gym and what condition it's in." },
  { icon: CreditCard, title: "Free for residents", text: "Your city pays one monthly price. Residents never pay to use Vigor." },
];

function RequestDialog({ plan, onSent, onClose }) {
  async function send(fields) {
    await api.post("/api/plan-requests", { ...fields, plan_id: plan.plan_id });
    onSent(fields);
  }

  return (
    <FormDialog title={`Request the ${plan.plan_name} plan`} submitLabel="Send request" onSubmit={send} onClose={onClose}>
      <p className="text-sm text-muted">{formatMoney(plan.monthly_price)}/month. You won't be charged for sending a request.</p>
      <Input label="City or department" name="city_name" autoComplete="organization" maxLength={150} required />
      <Input label="Your name" name="contact_name" autoComplete="name" maxLength={200} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Work email" name="contact_email" type="email" autoComplete="email" maxLength={255} required />
        <Input label="Phone (optional)" name="contact_phone" type="tel" autoComplete="tel" maxLength={30} />
      </div>
      <TextArea label="Anything we should know? (optional)" name="message" maxLength={1000} placeholder="For example, how many outdoor gyms you have" />
    </FormDialog>
  );
}

export default function ForCities() {
  usePageTitle("For cities");
  const [plans, setPlans] = useState(null);
  const [failed, setFailed] = useState(false);
  const [requesting, setRequesting] = useState(null);
  // The details from the request that was just sent.
  const [sent, setSent] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/subscription-plans", { signal: controller.signal })
      .then((data) => setPlans(data.filter((plan) => plan.is_active)))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-wider text-success">For cities</p>
        <h1 className="mt-2 max-w-2xl text-4xl font-bold text-primary">Run your city's outdoor gyms with Vigor</h1>
        <p className="mt-3 max-w-2xl text-muted">
          For city governments and parks departments. Just looking for somewhere to work out?{" "}
          <Link to="/gyms" className="font-semibold text-primary underline">Find a gym</Link>. It's free.
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-border bg-surface p-6">
              <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
              <h2 className="mt-4 text-lg font-semibold">{title}</h2>
              <p className="mt-2 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-3xl font-bold text-primary">City plans</h2>
          <p className="mt-2 text-muted">Send a request and we'll set up your city and your staff's accounts.</p>

          <div role="status">
            {sent && (
              <p className="mt-8 rounded-lg border border-secondary/40 bg-green-50 p-4">
                <strong>Request sent.</strong> We'll contact you at {sent.contact_email} about setting up {sent.city_name}.
              </p>
            )}
          </div>
          {failed && <div className="mt-8"><ErrorMessage message="Couldn't load the plans. You can still email us about pricing." /></div>}
          {!plans && !failed && <LoadingSpinner />}
          {plans && (
            <div className={`mt-8 grid gap-6 md:grid-cols-2 ${plans.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
              {plans.map((plan) => (
                <article key={plan.plan_id} className="flex flex-col rounded-xl border border-border bg-background p-6">
                  <h3 className="text-xl font-bold text-primary">{plan.plan_name}</h3>
                  <p className="mt-2">
                    <span className="text-3xl font-bold">{formatMoney(plan.monthly_price)}</span>
                    <span className="text-sm text-muted"> / month</span>
                  </p>
                  <p className="mt-3 font-medium">{gymLimit(plan.max_gyms)}</p>
                  <p className="mt-2 flex-1 text-muted">{plan.description}</p>
                  <button
                    type="button"
                    onClick={() => setRequesting(plan)}
                    className="mt-6 rounded-lg bg-primary px-5 py-3 font-semibold text-white transition-colors hover:bg-primary-hover"
                  >
                    Request {plan.plan_name}
                  </button>
                </article>
              ))}
            </div>
          )}

          <p className="mt-8 text-sm text-muted">
            Have questions first? <a href={`mailto:${siteInfo.email}`} className="font-semibold text-primary underline">Email us</a>.
            {" "}City already on Vigor? <Link to="/login" className="font-semibold text-primary underline">Staff log in</Link>.
          </p>
        </div>
      </section>

      {requesting && <RequestDialog plan={requesting} onSent={setSent} onClose={() => setRequesting(null)} />}
    </>
  );
}
