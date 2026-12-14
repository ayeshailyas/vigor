import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import ErrorMessage from "../../components/ErrorMessage";
import Input from "../../components/Input";
import { useAuth } from "../../context/auth";
import { validateEmail } from "../../utils/validation";
import { usePageTitle } from "../../utils/usePageTitle";

// Accounts from database/scripts/demo-seed.sql. Only offered while developing, so
// the deployed site never shows them.
const seedAccounts = import.meta.env.DEV ? {
  password: "VigorDev123!",
  users: [
    { label: "Admin", email: "avery.quinn@vigor.example" },
    { label: "Manager, New York City", email: "nina.brooks@nycfitness.example" },
    { label: "Staff, New York City", email: "marcus.bell@nycfitness.example" },
    { label: "Manager, Rivermark (payment due soon)", email: "priya.shah@rivermark.example" },
    { label: "Staff, Cedar Hollow (expired subscription)", email: "luis.ortega@cedarhollow.example" },
    { label: "Member", email: "maya.chen@example.com" },
  ],
} : null;

function loginError(error) {
  if (error.status === 401) return "That email and password don't match an account. Check both and try again.";
  return error.message;
}

// GuestOnly redirects once login() succeeds.
export default function Login() {
  usePageTitle("Log in");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const { state } = useLocation();

  function clearError(event) {
    const { name } = event.target;
    setErrors((current) => ({ ...current, [name]: "", form: "" }));
  }

  async function signIn(email, password) {
    setErrors({});
    setSubmitting(true);
    try {
      await login({ email, password });
    } catch (error) {
      setErrors({ form: loginError(error) });
      setSubmitting(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const { email, password } = event.currentTarget.elements;
    const found = {
      email: validateEmail(email.value),
      password: password.value ? "" : "Enter your password.",
    };
    setErrors(found);
    if (found.email || found.password) {
      (found.email ? email : password).focus();
      return;
    }

    signIn(email.value.trim(), password.value);
  }

  return (
    <section className={`mx-auto grid gap-6 px-4 py-10 sm:px-6 lg:py-16 ${seedAccounts ? "max-w-4xl lg:grid-cols-2" : "max-w-xl"}`}>
      <Card className="sm:p-8">
        <h1 className="text-3xl font-bold text-primary">Log in to Vigor</h1>
        <form className="mt-6 grid gap-4" onSubmit={handleSubmit} onChange={clearError} noValidate>
          <Input label="Email" name="email" type="email" autoComplete="username" required error={errors.email} />
          <Input label="Password" name="password" type="password" autoComplete="current-password" required error={errors.password} />
          {errors.form && <ErrorMessage message={errors.form} />}
          <Button type="submit" disabled={submitting}>{submitting ? "Logging in…" : "Log in"}</Button>
        </form>
        <p className="mt-6 border-t border-border pt-5 text-sm text-muted">
          First time using Vigor?{" "}
          <Link to="/register" state={state} className="font-semibold text-primary underline">Sign up for an account</Link>
        </p>
        <p className="mt-3 text-sm text-muted">
          Work for a city or parks department? Your manager or Vigor sets up your account.{" "}
          <Link to="/for-cities" className="font-semibold text-primary underline">See Vigor for cities</Link>
        </p>
      </Card>

      {seedAccounts && (
        <Card className="self-start">
          <h2 className="text-xl font-bold text-primary">Test accounts</h2>
          <p className="mt-2 text-sm text-muted">From the seed data. Only shown while developing, and needs the backend running.</p>
          <ul className="mt-4 grid gap-2">
            {seedAccounts.users.map(({ label, email }) => (
              <li key={email}>
                <button
                  type="button" disabled={submitting} onClick={() => signIn(email, seedAccounts.password)}
                  className="w-full rounded-lg border border-border px-4 py-2.5 text-left hover:bg-green-50 disabled:opacity-50"
                >
                  <span className="block font-medium text-primary">{label}</span>
                  <span className="block text-xs text-muted">{email}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}
