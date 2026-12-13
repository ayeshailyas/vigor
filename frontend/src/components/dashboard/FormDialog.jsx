import { useState } from "react";
import Button from "../Button";
import Dialog from "./Dialog";

// A modal form, also used for confirmations. onSubmit gets the form's fields as
// an object; the dialog closes when it succeeds and shows the error if it throws.
export default function FormDialog({ title, submitLabel, danger = false, submitDisabled = false, onSubmit, onClose, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(
      [...new FormData(event.currentTarget)].map(([name, value]) => [name, name === "password" ? value : value.trim()]),
    );
    setBusy(true);
    setError("");
    try {
      await onSubmit(fields);
      onClose();
    } catch (failure) {
      setError(failure.status ? failure.message : "Couldn't reach the server. Try again in a moment.");
      setBusy(false);
    }
  }

  return (
    <Dialog title={title} busy={busy} onClose={onClose}>
      <form onSubmit={handleSubmit} className="grid gap-4">
        {children}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={busy}>Close</Button>
          <Button type="submit" variant={danger ? "danger" : "primary"} disabled={busy || submitDisabled}>
            {busy ? "Saving…" : submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
