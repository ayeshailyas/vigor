import { useState } from "react";
import Button from "../Button";
import { errorMessage } from "../../utils/errors";

// A form on the page itself; FormDialog is the pop-up version. onSubmit gets the
// fields as an object and closes the form itself; if it throws, the error is shown here.
export default function InlineForm({ label, submitLabel, submitDisabled = false, onSubmit, onCancel, cancelLabel = "Cancel", className = "", children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const fields = Object.fromEntries([...new FormData(event.currentTarget)].map(([name, value]) => [name, value.trim()]));
    setBusy(true);
    setError("");
    try {
      await onSubmit(fields);
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-label={label} className={`grid gap-4 ${className}`}>
      {children}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy || submitDisabled}>{busy ? "Saving…" : submitLabel}</Button>
        <Button variant="outline" onClick={onCancel} disabled={busy}>{cancelLabel}</Button>
      </div>
    </form>
  );
}
