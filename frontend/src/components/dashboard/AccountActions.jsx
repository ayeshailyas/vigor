import { useState } from "react";
import RowAction from "./RowAction";
import { api } from "../../services/api";
import { errorMessage } from "../../utils/errors";

// What can be done to one account, shown under it. Each button acts right away, except that
// deactivating asks once more. `onReset` gets the account with its temporary password.
export default function AccountActions({ account, path, canHaveManagers, onReset, reload }) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/users/${account.user_id}`;

  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError(errorMessage(failure));
    }
    setBusy(false);
  }

  const resetPassword = () => run(async () => onReset(await api.post(`${url}/reset-password`)));
  const toggleManager = () => run(async () => {
    await api.patch(`${path}/${account.user_id}`, { is_manager: !account.is_manager });
    await reload();
  });
  const deactivate = () => run(async () => {
    await api.delete(url);
    await reload();
  });

  const row = "flex flex-col items-start gap-x-6 gap-y-1 py-2.5 sm:flex-row sm:items-center sm:justify-between";
  return (
    <div className="mb-3 divide-y divide-border rounded-lg border border-border bg-surface px-4 py-1">
      <div className={row}>
        <p className="text-muted">Logs them out and gives you a temporary password to share.</p>
        <RowAction disabled={busy} onClick={resetPassword}>Reset password</RowAction>
      </div>
      {canHaveManagers && (
        <div className={row}>
          <p className="text-muted">Managers handle the city's staff accounts and subscription.</p>
          <RowAction disabled={busy} onClick={toggleManager}>{account.is_manager ? "Remove as manager" : "Make manager"}</RowAction>
        </div>
      )}
      <div className={row}>
        <p className="text-muted">
          {confirming ? `Deactivate ${account.first_name}? This can't be undone.` : "For when they leave. Their email can't be used again."}
        </p>
        {confirming ? (
          <span className="flex gap-4">
            <RowAction disabled={busy} onClick={() => setConfirming(false)} autoFocus>Keep</RowAction>
            <RowAction danger disabled={busy} onClick={deactivate}>Deactivate</RowAction>
          </span>
        ) : <RowAction danger disabled={busy} onClick={() => setConfirming(true)}>Deactivate account</RowAction>}
      </div>
      {error && <p role="alert" className="py-2.5 text-danger">{error}</p>}
    </div>
  );
}
