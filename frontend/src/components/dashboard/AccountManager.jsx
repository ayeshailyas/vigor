import { useState } from "react";
import Input from "../Input";
import FormDialog from "./FormDialog";
import RowAction from "./RowAction";
import TemporaryPasswordDialog from "./TemporaryPasswordDialog";
import { useAuth } from "../../context/auth";
import { api } from "../../services/api";

function Tag({ children, className = "bg-gray-100 text-gray-700" }) {
  return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

// Lists accounts, with adding, resetting passwords, and deactivating. `path` is
// the endpoint that creates them. `noun` is what one is called, like "employee".
export default function AccountManager({ title, noun, accounts, path, canHaveManagers = false, reload }) {
  const { user: me } = useAuth();
  // The open dialog: { type: "add" | "reset" | "deactivate" | "manager", account }
  const [dialog, setDialog] = useState(null);
  const [issued, setIssued] = useState(null);
  const account = dialog?.account;
  const name = account && `${account.first_name} ${account.last_name}`;
  const close = () => setDialog(null);

  async function add({ is_manager: manager, ...fields }) {
    const body = canHaveManagers ? { ...fields, is_manager: manager === "on" } : fields;
    setIssued(await api.post(path, body));
    await reload();
  }

  async function reset() {
    setIssued(await api.post(`/api/users/${account.user_id}/reset-password`));
    await reload();
  }

  async function deactivate() {
    await api.delete(`/api/users/${account.user_id}`);
    await reload();
  }

  async function toggleManager() {
    await api.patch(`${path}/${account.user_id}`, { is_manager: !account.is_manager });
    await reload();
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        <RowAction onClick={() => setDialog({ type: "add" })}>Add {noun}</RowAction>
      </div>
      {accounts.length === 0 ? <p className="mt-2 text-sm text-muted">No {noun}s yet.</p> : (
        <ul className="mt-1 divide-y divide-border text-sm">
          {accounts.map((item) => (
            <li key={item.user_id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{item.first_name} {item.last_name}</p>
                  {Boolean(item.is_manager) && <Tag className="bg-green-100 text-green-800">Manager</Tag>}
                  {item.user_id === me.user_id && <Tag>You</Tag>}
                  {Boolean(item.is_active && item.must_change_password) && <Tag className="bg-amber-100 text-amber-800">Temporary password</Tag>}
                </div>
                <p className="truncate text-xs text-muted">{item.email}</p>
              </div>
              {!item.is_active && <span className="text-xs text-muted">Deactivated</span>}
              {Boolean(item.is_active) && item.user_id !== me.user_id && (
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {canHaveManagers && (
                    <RowAction onClick={() => setDialog({ type: "manager", account: item })}>
                      {item.is_manager ? "Remove as manager" : "Make manager"}
                    </RowAction>
                  )}
                  <RowAction onClick={() => setDialog({ type: "reset", account: item })}>Reset password</RowAction>
                  <RowAction danger onClick={() => setDialog({ type: "deactivate", account: item })}>Deactivate</RowAction>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {dialog?.type === "add" && (
        <FormDialog title={`Add ${/^[aeiou]/.test(noun) ? "an" : "a"} ${noun}`} submitLabel={`Add ${noun}`} onSubmit={add} onClose={close}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="First name" name="first_name" autoComplete="off" maxLength={100} required />
            <Input label="Last name" name="last_name" autoComplete="off" maxLength={100} required />
          </div>
          <Input label="Email" name="email" type="email" autoComplete="off" maxLength={255} required />
          {canHaveManagers && (
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" name="is_manager" className="mt-0.5 h-4 w-4 accent-primary" />
              <span>
                <span className="font-medium">Make them a manager</span>
                <span className="block text-muted">Managers can add, reset, and deactivate this city's employee accounts.</span>
              </span>
            </label>
          )}
          <p className="text-sm text-muted">You'll get a temporary password to share with them.</p>
        </FormDialog>
      )}
      {dialog?.type === "reset" && (
        <FormDialog title={`Reset ${name}'s password?`} submitLabel="Reset password" onSubmit={reset} onClose={close}>
          <p className="text-sm text-muted">Their current password will stop working and they'll be logged out everywhere. You'll get a temporary password to share with them.</p>
        </FormDialog>
      )}
      {dialog?.type === "deactivate" && (
        <FormDialog title={`Deactivate ${name}?`} submitLabel="Deactivate" danger onSubmit={deactivate} onClose={close}>
          <p className="text-sm text-muted">They won't be able to log in again. There's no way to reactivate an account from here yet.</p>
        </FormDialog>
      )}
      {dialog?.type === "manager" && (
        <FormDialog
          title={account.is_manager ? `Remove ${name} as a manager?` : `Make ${name} a manager?`}
          submitLabel={account.is_manager ? "Remove as manager" : "Make manager"} onSubmit={toggleManager} onClose={close}
        >
          <p className="text-sm text-muted">
            {account.is_manager
              ? "They'll keep their employee account but won't be able to manage other people's."
              : "They'll be able to add, reset, and deactivate this city's employee accounts, including other managers."}
          </p>
        </FormDialog>
      )}
      {issued && (
        <TemporaryPasswordDialog user={issued.user} password={issued.temporary_password} onClose={() => setIssued(null)} />
      )}
    </>
  );
}
