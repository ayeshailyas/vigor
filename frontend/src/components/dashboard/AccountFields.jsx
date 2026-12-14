import Input from "../Input";

// The fields for a new account, in a pop-up or on the page.
export default function AccountFields({ canHaveManagers = false, defaults = {} }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="First name" name="first_name" defaultValue={defaults.first_name} autoComplete="off" maxLength={100} required autoFocus />
        <Input label="Last name" name="last_name" defaultValue={defaults.last_name} autoComplete="off" maxLength={100} required />
      </div>
      <Input label="Email" name="email" type="email" defaultValue={defaults.email} autoComplete="off" maxLength={255} required />
      {canHaveManagers && (
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="is_manager" defaultChecked={defaults.is_manager} className="mt-0.5 h-4 w-4 accent-primary" />
          <span>
            <span className="font-medium">Make them a manager</span>
            <span className="block text-muted">Managers can add, reset, and deactivate this city's staff accounts.</span>
          </span>
        </label>
      )}
      <p className="text-sm text-muted">You'll get a temporary password to share with them.</p>
    </>
  );
}
