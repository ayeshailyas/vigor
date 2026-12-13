import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import ErrorMessage from "../../components/ErrorMessage";
import Input from "../../components/Input";
import { useAuth } from "../../context/auth";
import { validateEmail } from "../../utils/validation";

function loginError(error) {
  if (error.status === 401) return "That email and password don't match an account. Check both and try again.";
  if (error.status === 403) return "This account has been deactivated. Contact Vigor support for help.";
  return error.message;
}

// GuestOnly redirects once login() succeeds.
export default function Login() {
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const { state } = useLocation();

  function clearError(event) {
    const { name } = event.target;
    setErrors((current) => ({ ...current, [name]: "", form: "" }));
  }

  async function handleSubmit(event) {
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

    setSubmitting(true);
    try {
      await login({ email: email.value.trim(), password: password.value });
    } catch (error) {
      setErrors({ form: loginError(error) });
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl px-4 py-10 sm:px-6 lg:py-16">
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
          <Link to="/register" state={state} className="font-semibold text-primary underline">Create an account</Link>
        </p>
      </Card>
    </section>
  );
}
