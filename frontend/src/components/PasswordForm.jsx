import { useState } from "react";
import Button from "./Button";
import ErrorMessage from "./ErrorMessage";
import Input from "./Input";
import PasswordChecklist from "./PasswordChecklist";
import { useAuth } from "../context/auth";
import { validateNewPassword } from "../utils/validation";

const CHECKLIST_ID = "new-password-requirements";
const EMPTY = { current_password: "", new_password: "" };

// Changes a password, or replaces a temporary one after the first login.
export default function PasswordForm() {
  const { user, temporaryPassword, changePassword } = useAuth();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const currentName = user.must_change_password ? "temporary password" : "current password";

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
    <form className="grid gap-4" onSubmit={handleSubmit} noValidate>
      {/* Tells password managers which account this is. */}
      <input type="text" autoComplete="username" value={user.email} readOnly hidden />
      {!temporaryPassword && (
        <Input
          label={user.must_change_password ? "Temporary password" : "Current password"} name="current_password" type="password"
          autoComplete="current-password" value={values.current_password} onChange={handleChange} error={errors.current_password} required
        />
      )}
      <Input
        label="New password" name="new_password" type="password" autoComplete="new-password"
        value={values.new_password} onChange={handleChange} error={errors.new_password} aria-describedby={CHECKLIST_ID} required
      />
      <PasswordChecklist id={CHECKLIST_ID} password={values.new_password} />
      {errors.form && <ErrorMessage message={errors.form} />}
      <Button type="submit" disabled={submitting} className="sm:justify-self-start">{submitting ? "Saving…" : "Save password"}</Button>
      <p role="status" className={saved ? "text-sm font-medium text-primary" : "sr-only"}>{saved && "Your password has been changed."}</p>
    </form>
  );
}
