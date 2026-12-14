import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import ErrorMessage from "../../components/ErrorMessage";
import Input from "../../components/Input";
import PasswordChecklist from "../../components/PasswordChecklist";
import { useAuth } from "../../context/auth";
import { validateEmail, validateNewPassword } from "../../utils/validation";
import { usePageTitle } from "../../utils/usePageTitle";

const CHECKLIST_ID = "password-requirements";

const validators = {
  first_name: (value) => (value.trim() ? "" : "Enter your first name."),
  last_name: (value) => (value.trim() ? "" : "Enter your last name."),
  email: validateEmail,
  password: validateNewPassword,
};

// GuestOnly redirects once register() succeeds.
export default function Register() {
  usePageTitle("Sign up");
  const [values, setValues] = useState({ first_name: "", last_name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const { state } = useLocation();

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "", form: "" }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const { elements } = event.currentTarget;
    const found = Object.fromEntries(
      Object.entries(validators).map(([name, validate]) => [name, validate(values[name])]),
    );
    setErrors(found);
    const firstInvalid = Object.keys(found).find((name) => found[name]);
    if (firstInvalid) {
      elements[firstInvalid].focus();
      return;
    }

    setSubmitting(true);
    try {
      await register({
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
    } catch (error) {
      setSubmitting(false);
      if (error.status === 409) {
        setErrors({ email: "An account with this email already exists. Log in instead, or use a different email." });
        elements.email.focus();
      } else {
        setErrors({ form: error.message });
      }
    }
  }

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: handleChange,
    required: true,
  });

  return (
    <section className="mx-auto max-w-xl px-4 py-10 sm:px-6 lg:py-16">
      <Card className="sm:p-8">
        <h1 className="text-3xl font-bold text-primary">Create a member account</h1>
        <form className="mt-6 grid gap-4" onSubmit={handleSubmit} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="First name" autoComplete="given-name" maxLength={100} {...field("first_name")} />
            <Input label="Last name" autoComplete="family-name" maxLength={100} {...field("last_name")} />
          </div>
          <Input label="Email" type="email" autoComplete="email" {...field("email")} />
          <Input label="Password" type="password" autoComplete="new-password" aria-describedby={CHECKLIST_ID} {...field("password")} />
          <PasswordChecklist id={CHECKLIST_ID} password={values.password} />
          {errors.form && <ErrorMessage message={errors.form} />}
          <Button type="submit" disabled={submitting}>{submitting ? "Creating account…" : "Create account"}</Button>
        </form>
        <p className="mt-6 border-t border-border pt-5 text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" state={state} className="font-semibold text-primary underline">Log in</Link>
        </p>
        <p className="mt-2 text-sm text-muted">
          Signing up for a city or parks department?{" "}
          <Link to="/for-cities" className="font-semibold text-primary underline">See Vigor for cities</Link>
        </p>
      </Card>
    </section>
  );
}
