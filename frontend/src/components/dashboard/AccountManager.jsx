import { useState } from "react";
import Button from "../Button";
import AddAccountDialog from "./AddAccountDialog";
import OptionDialog from "./OptionDialog";
import RowAction from "./RowAction";
import TemporaryPasswordDialog from "./TemporaryPasswordDialog";
import { useAuth } from "../../context/auth";
import { api } from "../../services/api";

function Tag({ children, className = "bg-gray-100 text-gray-700" }) {
  return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

// Lists accounts, with adding and managing them. `path` is the endpoint that
// creates them. `noun` is what one is called, like "staff member".
export default function AccountManager({ title, noun, accounts, path, canHaveManagers = false, reload }) {
  const { user: me } = useAuth();
  const [adding, setAdding] = useState(false);
  const [managing, setManaging] = useState(null);
  const [issued, setIssued] = useState(null);
  const hasManager = accounts.some((account) => account.is_active && account.is_manager);
  // Managers first, then everyone else, with deactivated accounts last.
  const rows = [...accounts].sort((a, b) => b.is_active - a.is_active || b.is_manager - a.is_manager);

  async function showPassword(result) {
    setIssued(result);
    await reload();
  }

  function optionsFor(account) {
    const url = `/api/users/${account.user_id}`;
    return [
      {
        label: "Reset password",
        text: "For when they're locked out. They're logged out everywhere, and you get a temporary password to share with them.",
        onSubmit: async () => showPassword(await api.post(`${url}/reset-password`)),
      },
      ...(canHaveManagers ? [{
        label: account.is_manager ? "Remove as manager" : "Make manager",
        text: account.is_manager
          ? "They keep their staff account but can't manage other people's or the subscription."
          : "They can manage this city's staff accounts, including other managers, and see and change its subscription.",
        onSubmit: async () => {
          await api.patch(`${path}/${account.user_id}`, { is_manager: !account.is_manager });
          await reload();
        },
      }] : []),
      {
        label: "Deactivate account",
        text: "For when they leave. It can't be undone from here, and their email can't be used for a new account.",
        danger: true,
        onSubmit: async () => {
          await api.delete(url);
          await reload();
        },
      },
    ];
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <Button variant="outline" onClick={() => setAdding(true)}>Add {noun}</Button>
      </div>
      {rows.length === 0 ? <p className="mt-2 text-sm text-muted">No {noun}s yet.</p> : (
        <ul className="mt-1 divide-y divide-border text-sm">
          {rows.map((item) => (
            <li key={item.user_id} className="flex items-center justify-between gap-4 py-3">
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
                <RowAction onClick={() => setManaging(item)} aria-label={`Manage ${item.first_name} ${item.last_name}`}>Manage</RowAction>
              )}
            </li>
          ))}
        </ul>
      )}

      {adding && (
        <AddAccountDialog
          noun={noun} path={path} canHaveManagers={canHaveManagers} defaults={{ is_manager: !hasManager }}
          onAdded={showPassword} onClose={() => setAdding(false)}
        />
      )}
      {managing && (
        <OptionDialog
          title={`Manage ${managing.first_name} ${managing.last_name}`}
          options={optionsFor(managing)} onClose={() => setManaging(null)}
        />
      )}
      {issued && (
        <TemporaryPasswordDialog user={issued.user} password={issued.temporary_password} onClose={() => setIssued(null)} />
      )}
    </>
  );
}
