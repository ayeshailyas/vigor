import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import ErrorMessage from "../../components/ErrorMessage";
import Input from "../../components/Input";
import PasswordChecklist from "../../components/PasswordChecklist";
import { useAuth } from "../../context/auth";
import { landingPage } from "../../utils/authRedirect";
import { validateNewPassword } from "../../utils/validation";

const CHECKLIST_ID = "new-password-requirements";
const EMPTY = { current_password: "", new_password: "" };

// Change a password, or replace a temporary one after the first login.
export default function Account() {
  const { user, temporaryPassword, changePassword } = useAuth();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const navigate = useNavigate();
  const isTemporary = Boolean(user.must_change_password);
  const currentName = isTemporary ? "temporary password" : "current password";

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "", form: "" }));
    setSaved(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const { elements } = event.currentTarget;
    const current = temporaryPassword || values.current_password;
    const found = {
      current_password: current ? "" : `Enter your ${currentName}.`,
      new_password: validateNewPassword(values.new_password)
        || (values.new_password === current ? `Choose a password that's different from your ${currentName}.` : ""),
    };
    setErrors(found);
    const firstInvalid = Object.keys(found).find((name) => found[name]);
    if (firstInvalid) {
      elements[firstInvalid].focus();
      return;
    }

    setSubmitting(true);
    try {
      await changePassword({ current_password: current, new_password: values.new_password });
      if (isTemporary) {
        navigate(landingPage(user), { replace: true });
        return;
      }
      setValues(EMPTY);
      setSaved(true);
    } catch (error) {
      setErrors(error.status === 401 && !temporaryPassword
        ? { current_password: `That isn't your ${currentName}. Check it and try again.` }
        : { form: error.message });
    }
    setSubmitting(false);
  }

  return (
    <section className="mx-auto max-w-xl px-4 py-10 sm:px-6 lg:py-16">
      <Card className="sm:p-8">
        {isTemporary ? (
          <>
            <h1 className="text-3xl font-bold text-primary">Choose your password</h1>
            <p className="mt-2 text-muted">
              Welcome, {user.first_name}. Replace your temporary password with one only you know to finish setting up your account.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold text-primary">Your account</h1>
            <p className="mt-2 font-medium">{user.first_name} {user.last_name}</p>
            <p className="text-sm text-muted">{user.email}</p>
            <h2 className="mt-6 border-t border-border pt-6 text-xl font-bold text-primary">Change password</h2>
            <p className="mt-1 text-sm text-muted">This logs you out on your other devices.</p>
          </>
        )}
        <form className="mt-6 grid gap-4" onSubmit={handleSubmit} noValidate>
          {/* Tells password managers which account this is. */}
          <input type="text" autoComplete="username" value={user.email} readOnly hidden />
          {!temporaryPassword && (
            <Input
              label={isTemporary ? "Temporary password" : "Current password"} name="current_password" type="password"
              autoComplete="current-password" value={values.current_password} onChange={handleChange} error={errors.current_password} required
            />
          )}
          <Input
            label="New password" name="new_password" type="password" autoComplete="new-password"
            value={values.new_password} onChange={handleChange} error={errors.new_password} aria-describedby={CHECKLIST_ID} required
          />
          <PasswordChecklist id={CHECKLIST_ID} password={values.new_password} />
          {errors.form && <ErrorMessage message={errors.form} />}
          <Button type="submit" disabled={submitting}>{submitting ? "Saving…" : "Save password"}</Button>
          <p role="status" className={saved ? "text-sm font-medium text-primary" : "sr-only"}>{saved && "Your password has been changed."}</p>
        </form>
      </Card>
    </section>
  );
}
