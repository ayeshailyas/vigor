import { useState } from "react";
import Button from "../Button";
import Dialog from "./Dialog";
import { formatDate } from "../../utils/format";

// Shows a temporary password. This is the only time it can be seen.
export default function TemporaryPasswordDialog({ user, password, onClose }) {
  const [copyStatus, setCopyStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopyStatus("Copied.");
    } catch {
      setCopyStatus("Couldn't copy. Select the password and copy it yourself.");
    }
  }

  return (
    <Dialog title={`${user.first_name}'s temporary password`} onClose={onClose}>
      <dl className="grid gap-3 rounded-lg bg-background p-4">
        <div>
          <dt className="text-sm text-muted">Email</dt>
          <dd className="break-all font-medium">{user.email}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Temporary password</dt>
          <dd className="select-all font-mono text-lg font-semibold">{password}</dd>
        </div>
      </dl>
      <p className="mt-4 text-sm text-muted">
        Vigor doesn't email this, so share it with {user.first_name} privately. It works until{" "}
        {formatDate(user.temp_password_expires_at)} and won't be shown again. They'll choose their own password when they log in.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        <p role="status" className="mr-auto text-sm">{copyStatus}</p>
        <Button variant="outline" onClick={copy}>Copy password</Button>
        <Button onClick={onClose}>Done</Button>
      </div>
    </Dialog>
  );
}
