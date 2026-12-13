import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, Dumbbell, Leaf, Trophy } from "lucide-react";
import PaymentModal from "../../components/PaymentModal";
import { useAuth } from "../../context/auth";
import { fullPrice, mockPlans, planPrice, YEARLY_DISCOUNT } from "../../data/mockPlans";
import { loginState } from "../../utils/authRedirect";

const icons = { leaf: Leaf, dumbbell: Dumbbell, trophy: Trophy };

export default function Pricing() {
  const [billing, setBilling] = useState("monthly");
  const [selectedPlan, setSelectedPlan] = useState(null);
  const { user, changePlan } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const activePlanId = user?.plan_id;

  function choosePlan(plan) {
    if (user) setSelectedPlan(plan);
    else navigate("/login", { state: loginState(location) });
  }

  return (
    <section className="py-12 lg:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h1 className="text-4xl font-bold text-primary">Subscription plans</h1>
        <p className="mt-3 text-muted">Pick the plan that fits your training. Change or cancel anytime.</p>

        <div className="mt-6 inline-flex rounded-full border border-border bg-surface p-1 text-sm font-medium">
          {["monthly", "yearly"].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setBilling(option)}
              className={`rounded-full px-5 py-2 capitalize transition-colors ${
                billing === option ? "bg-primary text-white" : "text-muted hover:text-primary"
              }`}
            >
              {option}
              {option === "yearly" && (
                <span className={`ml-2 text-xs ${billing === option ? "text-green-200" : "text-success"}`}>
                  Save {YEARLY_DISCOUNT * 100}%
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-3">
          {mockPlans.map((plan) => {
            const Icon = icons[plan.icon];
            const price = planPrice(plan, billing);
            const isActive = plan.plan_id === activePlanId;

            return (
              <article
                key={plan.plan_id}
                className="relative flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-lg shadow-primary/5 transition-transform hover:-translate-y-1"
              >
                {plan.popular && (
                  <span className="absolute right-3 top-3 z-10 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-primary">
                    Most popular
                  </span>
                )}

                <header
                  className={`bg-gradient-to-br ${plan.gradient} px-6 pb-10 pt-8 text-center text-white`}
                  style={{ clipPath: "ellipse(120% 100% at 50% 0%)" }}
                >
                  <Icon className="mx-auto h-10 w-10" strokeWidth={1.5} aria-hidden="true" />
                  <h2 className="mt-3 text-2xl font-medium">{plan.name}</h2>
                </header>

                <ul className="flex-1 space-y-3 px-8 pt-6 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature.text} className="flex items-start gap-3">
                      <Check className={`mt-0.5 h-4 w-4 shrink-0 ${plan.accent}`} aria-hidden="true" />
                      <span className="text-muted">
                        <strong className="font-semibold text-text">{feature.highlight}</strong> {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="px-8 pb-8 pt-8 text-center">
                  {price === 0 ? (
                    <p className="text-2xl font-bold tracking-wide text-muted/70">FREE</p>
                  ) : (
                    <p className="flex items-center justify-center gap-2">
                      {billing === "yearly" && (
                        <span className="text-lg text-muted/70 line-through">
                          <span className="sr-only">Was </span>${fullPrice(plan, billing)}
                        </span>
                      )}
                      <span className={`text-3xl font-bold ${plan.accent}`}>${price}</span>
                      <span className="border-l border-border pl-2 text-left text-xs leading-tight text-muted">
                        per<br />{billing === "yearly" ? "year" : "month"}
                      </span>
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isActive}
                    onClick={() => choosePlan(plan)}
                    className={`mt-5 w-full rounded-lg py-3 text-sm font-semibold text-white shadow-md transition hover:brightness-110 disabled:cursor-default disabled:bg-none disabled:bg-border disabled:text-muted disabled:shadow-none ${plan.button}`}
                  >
                    {isActive ? "Current plan" : price === 0 ? "Switch to free" : "Get started"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {selectedPlan && (
        <PaymentModal
          plan={selectedPlan}
          billing={billing}
          price={planPrice(selectedPlan, billing)}
          originalPrice={fullPrice(selectedPlan, billing)}
          onClose={() => setSelectedPlan(null)}
          onSuccess={() => changePlan(selectedPlan.plan_id)}
        />
      )}
    </section>
  );
}
