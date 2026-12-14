import { useState } from "react";
import Button from "../../components/Button";
import Card from "../../components/Card";
import ErrorMessage from "../../components/ErrorMessage";
import Input from "../../components/Input";
import PasswordForm from "../../components/PasswordForm";
import FormDialog from "../../components/dashboard/FormDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import MunicipalityInfo from "../../components/staff/MunicipalityInfo";
import { useAuth } from "../../context/auth";
import { api } from "../../services/api";
import { formatMonth } from "../../utils/format";
import { validateEmail } from "../../utils/validation";

const validators = {
  first_name: (value) => (value ? "" : "Enter your first name."),
  last_name: (value) => (value ? "" : "Enter your last name."),
  email: validateEmail,
};

function ProfileForm() {
  const { user, updateProfile } = useAuth();
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  function handleChange({ target }) {
    setErrors((current) => ({ ...current, [target.name]: "", form: "" }));
    setSaved(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const { elements } = event.currentTarget;
    const names = Object.keys(validators);
    const values = Object.fromEntries(names.map((name) => [name, elements[name].value.trim()]));
    const found = Object.fromEntries(names.map((name) => [name, validators[name](values[name])]));
    setErrors(found);
    const firstInvalid = names.find((name) => found[name]);
    if (firstInvalid) {
      elements[firstInvalid].focus();
      return;
    }

    setBusy(true);
    setSaved(false);
    try {
      await updateProfile(values);
      setSaved(true);
    } catch (error) {
      setErrors(error.status === 409
        ? { email: "Another account already uses this email." }
        : { form: error.message });
    }
    setBusy(false);
  }

  const field = (name) => ({ name, defaultValue: user[name], error: errors[name], onChange: handleChange, required: true });

  return (
    <form className="grid gap-4" onSubmit={handleSubmit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="First name" autoComplete="given-name" maxLength={100} {...field("first_name")} />
        <Input label="Last name" autoComplete="family-name" maxLength={100} {...field("last_name")} />
      </div>
      <Input label="Email" type="email" autoComplete="email" {...field("email")} />
      {errors.form && <ErrorMessage message={errors.form} />}
      <Button type="submit" disabled={busy} className="sm:justify-self-start">{busy ? "Saving…" : "Save changes"}</Button>
      <p role="status" className={saved ? "text-sm font-medium text-primary" : "sr-only"}>{saved && "Your details have been saved."}</p>
    </form>
  );
}

export default function Settings() {
  const { user, logout } = useAuth();
  const [deactivating, setDeactivating] = useState(false);

  async function deactivate() {
    await api.delete("/api/users/me");
    // Not the login page, because this account no longer opens.
    logout({ to: "/" });
  }

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" description={`You joined Vigor in ${formatMonth(user.created_at)}.`} />
      <div className="grid gap-4">
        <Card>
          <h2 className="mb-4 text-xl font-bold text-primary">Your details</h2>
          <ProfileForm />
        </Card>
        {user.role === "Staff" && (
          <Card>
            <h2 className="mb-4 text-xl font-bold text-primary">Your municipality</h2>
            <MunicipalityInfo entityId={user.entity_id} />
          </Card>
        )}
        <Card>
          <h2 className="text-xl font-bold text-primary">Change password</h2>
          <p className="mb-4 mt-1 text-sm text-muted">This logs you out on your other devices.</p>
          <PasswordForm />
        </Card>
        {/* Staff and admin accounts are deactivated by whoever manages them. */}
        {user.role === "Member" && (
          <Card>
            <h2 className="text-xl font-bold text-primary">Deactivate account</h2>
            <p className="mb-4 mt-1 text-sm text-muted">Closes your account and logs you out everywhere.</p>
            <Button variant="danger" onClick={() => setDeactivating(true)} className="w-full sm:w-auto">Deactivate account</Button>
          </Card>
        )}
      </div>

      {deactivating && (
        <FormDialog title="Deactivate your account?" submitLabel="Deactivate account" danger onSubmit={deactivate} onClose={() => setDeactivating(false)}>
          <p className="text-sm text-muted">
            You won't be able to log in again or use {user.email} for a new account. Reviews you've written stay on gym pages, so delete them first if you don't want that.
          </p>
        </FormDialog>
      )}
    </div>
  );
}
