import { Check, Circle } from "lucide-react";
import { passwordRules } from "../utils/validation";

// Ticks off each password rule as the user types.
export default function PasswordChecklist({ id, password }) {
  const results = passwordRules.map((rule) => ({ ...rule, met: rule.test(password) }));
  const metCount = results.filter((rule) => rule.met).length;

  return (
    <div className="rounded-lg bg-background p-4 text-sm">
      <div id={id}>
        <p className="font-medium">Your password needs:</p>
        <ul className="mt-2 grid gap-1.5">
          {results.map(({ id: ruleId, label, met }) => {
            const Icon = met ? Check : Circle;
            return (
              <li key={ruleId} className={`flex items-center gap-2 transition-colors ${met ? "font-medium text-primary" : "text-muted"}`}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
                <span className="sr-only">{met ? "(met)" : "(not met yet)"}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <p role="status" className="sr-only">
        {password && `${metCount} of ${results.length} password requirements met`}
      </p>
    </div>
  );
}
