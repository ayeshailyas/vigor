import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Button from "../Button";
import Card from "../Card";
import ErrorMessage from "../ErrorMessage";
import LoadingSpinner from "../LoadingSpinner";
import ReviewForm from "../ReviewForm";
import Stars from "../Stars";
import FormDialog from "../dashboard/FormDialog";
import RowAction from "../dashboard/RowAction";
import { useAuth } from "../../context/auth";
import { api } from "../../services/api";
import { loginState } from "../../utils/authRedirect";
import { formatDate } from "../../utils/format";

const FIRST_SHOWN = 5;

function Review({ review, children }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{review.first_name} {review.last_name.charAt(0)}.</h3>
        <p className="text-xs text-muted">
          <time dateTime={review.created_at}>{formatDate(review.created_at)}</time>
          {review.updated_at !== review.created_at && " · Edited"}
        </p>
      </div>
      {children || (
        <>
          <div className="mt-1"><Stars rating={review.rating} /></div>
          {review.comment && <p className="mt-2 max-w-prose text-sm wrap-anywhere">{review.comment}</p>}
        </>
      )}
    </>
  );
}

// `onChange` runs after a review is added, edited, or deleted.
export default function GymReviews({ gym, onChange }) {
  const { user } = useAuth();
  const location = useLocation();
  const [{ reviews, error }, setState] = useState({ reviews: null, error: "" });
  const [form, setForm] = useState(null); // "write" | "edit"
  const [draft, setDraft] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const ownItem = useRef(null);
  const path = `/api/gyms/${gym.gym_id}/reviews`;

  const load = useCallback((signal) => (
    api.get(path, { signal }).then(
      (next) => {
        setState({ reviews: next, error: "" });
        return next;
      },
      (failure) => {
        if (!signal?.aborted) setState((current) => ({ ...current, error: failure.message }));
      },
    )
  ), [path]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const isMember = user?.role === "Member";
  const own = isMember ? reviews?.find((review) => review.user_id === user.user_id) : undefined;
  const average = reviews?.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  // Each member has one review per gym, so after that they edit it where it is.
  useEffect(() => {
    if (form === "edit") ownItem.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [form]);

  function startEdit(list = reviews) {
    if (list.findIndex((review) => review.user_id === user.user_id) >= FIRST_SHOWN) setShowAll(true);
    setForm("edit");
  }

  function closeForm() {
    setForm(null);
    setDraft(null);
  }

  async function refresh() {
    await load();
    onChange();
  }

  async function saveNew(review) {
    try {
      await api.post(path, review);
    } catch (failure) {
      if (failure.status !== 409) throw failure;
      // They reviewed it somewhere else since this page loaded. Keep what they wrote.
      const latest = await load();
      if (!latest?.some((item) => item.user_id === user.user_id)) throw failure;
      setDraft(review);
      startEdit(latest);
      return;
    }
    await refresh();
    closeForm();
  }

  async function saveEdit(review) {
    await api.put(`/api/reviews/${own.review_id}`, review);
    await refresh();
    closeForm();
  }

  async function deleteOwn() {
    await api.delete(`/api/reviews/${own.review_id}`);
    await refresh();
    closeForm();
  }

  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold text-primary">Reviews</h2>
          {average > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-lg font-bold">{average.toFixed(1)}</span>
              <Stars rating={average} />
              <span className="text-muted">({reviews.length})</span>
            </div>
          )}
        </div>
        {isMember && reviews && !form && (own || gym.is_active !== 0) && (
          <Button variant="outline" onClick={() => (own ? startEdit() : setForm("write"))}>
            {own ? "Edit your review" : "Write a review"}
          </Button>
        )}
      </div>

      {error && <div className="mt-4"><ErrorMessage message={`Couldn't load the latest reviews. ${error}`} /></div>}
      {!reviews && !error && <LoadingSpinner />}
      {reviews && !user && gym.is_active !== 0 && (
        <p className="mt-3 text-sm text-muted">
          <Link to="/login" state={loginState(location)} className="font-semibold text-primary underline">Log in</Link> to write a review.
        </p>
      )}

      {form === "write" && !own && (
        <div className="mt-4 rounded-lg bg-background p-4">
          <ReviewForm label={`Review ${gym.gym_name}`} submitLabel="Post review" onSave={saveNew} onClose={closeForm} />
        </div>
      )}

      {reviews?.length === 0 && !form && <p className="mt-4 text-muted">No reviews yet.</p>}
      {reviews?.length > 0 && (
        <ul className="mt-2 divide-y divide-border">
          {(showAll ? reviews : reviews.slice(0, FIRST_SHOWN)).map((review) => (review !== own ? (
            <li key={review.review_id} className="py-4"><Review review={review} /></li>
          ) : (
            <li key={review.review_id} ref={ownItem} className="-mx-3 rounded-lg border-l-4 border-l-primary bg-green-50 px-3 py-4">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">Your review</p>
              {draft && (
                <p role="status" className="mb-3 text-sm font-medium">
                  You've already reviewed this gym. Save to replace your earlier review with this one, or cancel to keep it.
                </p>
              )}
              <Review review={review}>
                {form === "edit" && (
                  <ReviewForm
                    key={draft ? "draft" : "saved"} label={`Edit your review of ${gym.gym_name}`} review={{ ...review, ...draft }}
                    submitLabel="Save review" onSave={saveEdit} onClose={closeForm}
                  />
                )}
              </Review>
              {form !== "edit" && (
                <div className="mt-3 flex gap-6">
                  <RowAction onClick={() => startEdit()} aria-label="Edit your review">Edit</RowAction>
                  <RowAction danger onClick={() => setDeleting(true)} aria-label="Delete your review">Delete</RowAction>
                </div>
              )}
            </li>
          )))}
        </ul>
      )}
      {reviews?.length > FIRST_SHOWN && (
        <div className="mt-3">
          <RowAction onClick={() => setShowAll(!showAll)}>{showAll ? "Show fewer reviews" : `Show all ${reviews.length} reviews`}</RowAction>
        </div>
      )}

      {deleting && (
        <FormDialog title="Delete your review?" submitLabel="Delete review" danger onSubmit={deleteOwn} onClose={() => setDeleting(false)}>
          <p className="text-sm text-muted">It will be removed for everyone. You can write a new one later.</p>
        </FormDialog>
      )}
    </Card>
  );
}
