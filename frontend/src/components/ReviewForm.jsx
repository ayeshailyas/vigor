import { useEffect, useRef, useState } from "react";
import Button from "./Button";
import ReviewFields from "./ReviewFields";

// Writes a review, or edits the one passed as `review`. `onSave` gets
// { rating, comment }, then closes the form or throws; the message is shown here.
export default function ReviewForm({ label, review, submitLabel, onSave, onClose }) {
  const form = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Start on the stars, so keyboard users land in the form that just opened.
  useEffect(() => {
    const stars = [...form.current.querySelectorAll("[name=rating]")];
    (stars.find((star) => star.checked) ?? stars[0]).focus();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const rating = Number(fields.get("rating"));
    if (!rating) {
      setError("Pick a star rating.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave({ rating, comment: fields.get("comment").trim() || null });
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <form ref={form} onSubmit={handleSubmit} aria-label={label} className="mt-3 grid gap-3">
      <ReviewFields review={review} />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : submitLabel}</Button>
        <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
      </div>
    </form>
  );
}
