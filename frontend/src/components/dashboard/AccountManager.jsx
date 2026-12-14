import { useState } from "react";
import Button from "../Button";
import AccountActions from "./AccountActions";
import AccountFields from "./AccountFields";
import InlineForm from "./InlineForm";
import RowAction from "./RowAction";
import TemporaryPasswordDialog from "./TemporaryPasswordDialog";
import { useAuth } from "../../context/auth";
import { createAccount } from "../../utils/accounts";

function Tag({ children, className = "bg-gray-100 text-gray-700" }) {
  return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

// Lists accounts, with adding and managing them. `path` is the endpoint that
// creates them. `noun` is what one is called, like "staff member".
export default function AccountManager({ title, noun, accounts, path, canHaveManagers = false, reload }) {
  const { user: me } = useAuth();
  const [adding, setAdding] = useState(false);
  // The ID of the account whose actions are showing.
  const [managing, setManaging] = useState(null);
  const [issued, setIssued] = useState(null);
  const hasManager = accounts.some((account) => account.is_active && account.is_manager);
  // Managers first, then everyone else, with deactivated accounts last.
  const rows = [...accounts].sort((a, b) => b.is_active - a.is_active || b.is_manager - a.is_manager);

  async function showPassword(result) {
    setIssued(result);
    await reload();
  }

  async function add(fields) {
    await showPassword(await createAccount(path, fields, canHaveManagers));
    setAdding(false);
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-primary">{title}</h2>
        {!adding && <Button variant="outline" onClick={() => { setAdding(true); setManaging(null); }}>Add {noun}</Button>}
      </div>
      {adding && (
        <InlineForm
          label={`Add ${noun}`} submitLabel={`Add ${noun}`} onSubmit={add} onCancel={() => setAdding(false)}
          className="my-3 rounded-lg border border-border bg-background p-4"
        >
          <AccountFields canHaveManagers={canHaveManagers} defaults={{ is_manager: !hasManager }} />
        </InlineForm>
      )}
      {rows.length === 0 ? <p className="mt-2 text-sm text-muted">No {noun}s yet.</p> : (
        <ul className="mt-1 divide-y divide-border text-sm">
          {rows.map((item) => (
            <li key={item.user_id}>
              <div className="flex items-center justify-between gap-4 py-3">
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
                  <RowAction
                    onClick={() => { setManaging(managing === item.user_id ? null : item.user_id); setAdding(false); }} aria-expanded={managing === item.user_id}
                    aria-label={`Manage ${item.first_name} ${item.last_name}`}
                  >
                    {managing === item.user_id ? "Done" : "Manage"}
                  </RowAction>
                )}
              </div>
              {Boolean(item.is_active) && managing === item.user_id && (
                <AccountActions account={item} path={path} canHaveManagers={canHaveManagers} onReset={showPassword} reload={reload} />
              )}
            </li>
          ))}
        </ul>
      )}

      {issued && (
        <TemporaryPasswordDialog user={issued.user} password={issued.temporary_password} onClose={() => setIssued(null)} />
      )}
    </>
  );
}
