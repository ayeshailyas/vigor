import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

// The modal window itself. `busy` keeps it open while something is saving.
export default function Dialog({ title, busy = false, onClose, children }) {
  const dialog = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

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
        <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="-m-1 shrink-0 rounded-md p-1 text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-primary">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-4">{children}</div>
    </dialog>
  );
}
