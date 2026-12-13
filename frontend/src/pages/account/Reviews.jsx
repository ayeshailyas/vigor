import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import ReviewFields from "../../components/ReviewFields";
import Stars from "../../components/Stars";
import FormDialog from "../../components/dashboard/FormDialog";
import PageHeader from "../../components/dashboard/PageHeader";
import RowAction from "../../components/dashboard/RowAction";
import { api } from "../../services/api";
import { formatDate } from "../../utils/format";

// Takes the place of the review's text while it's being edited.
function EditReview({ review, onSave, onClose }) {
  const form = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    form.current.querySelector("[name=rating]:checked").focus();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await onSave({ rating: Number(fields.get("rating")), comment: fields.get("comment").trim() || null });
      onClose();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <form
      ref={form} onSubmit={handleSubmit} className="mt-3 grid gap-3"
      aria-label={`Edit your review of ${review.gym_name}`}
    >
      <ReviewFields review={review} />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save review"}</Button>
        <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
      </div>
    </form>
  );
}

function ReviewCard({ review, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <h2 className="min-w-0 text-lg font-bold text-primary wrap-anywhere">
          <Link to={`/gyms/${review.gym_id}`} className="hover:underline">{review.gym_name}</Link>
        </h2>
        <p className="text-sm text-muted">
          {formatDate(review.created_at)}{review.updated_at !== review.created_at && " · Edited"}
        </p>
      </div>
      {editing ? <EditReview review={review} onSave={onSave} onClose={() => setEditing(false)} /> : (
        <>
          <div className="mt-2"><Stars rating={review.rating} size="h-5 w-5" /></div>
          {review.comment && <p className="mt-3 wrap-anywhere">{review.comment}</p>}
          <div className="mt-4 flex gap-6 border-t border-border pt-4">
            <RowAction onClick={() => setEditing(true)} aria-label={`Edit your review of ${review.gym_name}`}>Edit</RowAction>
            <RowAction danger onClick={onDelete} aria-label={`Delete your review of ${review.gym_name}`}>Delete</RowAction>
          </div>
        </>
      )}
    </Card>
  );
}

export default function Reviews() {
  const { data, reload } = useOutletContext();
  const { reviews } = data;
  const [deleting, setDeleting] = useState(null);

  async function saveReview(reviewId, changes) {
    await api.put(`/api/reviews/${reviewId}`, changes);
    await reload();
  }

  async function deleteReview() {
    await api.delete(`/api/reviews/${deleting.review_id}`);
    await reload();
  }

  return (
    <>
      <PageHeader title="Reviews" description="What you've said about the gyms you've visited." />
      {reviews.length === 0 && (
        <Card>
          <p className="text-muted">
            You haven't reviewed a gym yet.{" "}
            <Link to="/gyms" className="font-semibold text-primary underline">Find a gym to review</Link>
          </p>
        </Card>
      )}
      <ul className="grid gap-4">
        {reviews.map((review) => (
          <li key={review.review_id}>
            <ReviewCard
              review={review}
              onSave={(changes) => saveReview(review.review_id, changes)}
              onDelete={() => setDeleting(review)}
            />
          </li>
        ))}
      </ul>

      {deleting && (
        <FormDialog title="Delete this review?" submitLabel="Delete review" danger onSubmit={deleteReview} onClose={() => setDeleting(null)}>
          <p className="text-sm text-muted">
            Your review of {deleting.gym_name} will be removed for everyone. You can write a new one later.
          </p>
        </FormDialog>
      )}
    </>
  );
}
