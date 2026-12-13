import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import Button from "../Button";

// A modal form, also used for confirmations. onSubmit gets the form's fields as
// an object; the dialog closes when it succeeds and shows the error if it throws.
export default function FormDialog({ title, submitLabel, danger = false, submitDisabled = false, onSubmit, onClose, children }) {
  const dialog = useRef(null);
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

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
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl bg-surface p-6 text-text shadow-xl backdrop:bg-black/50"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-xl font-bold text-primary">{title}</h2>
        <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="text-muted hover:text-text">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <form onSubmit={handleSubmit} className="mt-4 grid gap-4">
        {children}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={busy}>Close</Button>
          <Button type="submit" variant={danger ? "danger" : "primary"} disabled={busy || submitDisabled}>
            {busy ? "Saving…" : submitLabel}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
