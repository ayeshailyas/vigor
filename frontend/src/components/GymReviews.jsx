import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Button from "./Button";
import Card from "./Card";
import ErrorMessage from "./ErrorMessage";
import LoadingSpinner from "./LoadingSpinner";
import ReviewFields from "./ReviewFields";
import Stars from "./Stars";
import { useAuth } from "../context/auth";
import { api } from "../services/api";
import { loginState } from "../utils/authRedirect";
import { formatDate } from "../utils/format";

function ReviewForm({ onSubmit }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
      await onSubmit({ rating, comment: fields.get("comment").trim() || null });
    } catch (failure) {
      setError(failure.message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 grid gap-3 rounded-lg bg-background p-4">
      <ReviewFields />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={busy} className="justify-self-start">{busy ? "Posting…" : "Post review"}</Button>
    </form>
  );
}

// What sits above the review list: the form, or the reason it isn't available.
function WriteReview({ user, alreadyReviewed, onSubmit }) {
  const location = useLocation();

  if (!user) {
    return (
      <p className="mt-4 rounded-lg bg-background p-4 text-sm text-muted">
        <Link to="/login" state={loginState(location)} className="font-semibold text-primary underline">
          Log in
        </Link>{" "}
        to write a review.
      </p>
    );
  }

  if (user.role !== "Member") {
    return <p className="mt-4 text-sm text-muted">Only member accounts can write reviews.</p>;
  }

  if (alreadyReviewed) {
    return (
      <p className="mt-4 text-sm text-muted">
        You've reviewed this gym.{" "}
        <Link to="/account/reviews" className="font-semibold text-primary underline">Edit or delete your review</Link>
      </p>
    );
  }

  return <ReviewForm onSubmit={onSubmit} />;
}

export default function GymReviews({ gymId }) {
  const { user } = useAuth();
  const [{ reviews, error }, setState] = useState({ reviews: null, error: "" });
  const path = `/api/gyms/${gymId}/reviews`;

  const load = useCallback((signal) => (
    api.get(path, { signal }).then(
      (next) => setState({ reviews: next, error: "" }),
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

  async function postReview(review) {
    await api.post(path, review);
    await load();
  }

  const average = reviews?.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-primary">Reviews</h2>
        {average > 0 && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-lg font-bold">{average.toFixed(1)}</span>
            <Stars rating={average} />
            <span className="text-muted">({reviews.length})</span>
          </div>
        )}
      </div>

      {error && <div className="mt-4"><ErrorMessage message={`Couldn't load the latest reviews. ${error}`} /></div>}
      {!reviews && !error && <LoadingSpinner />}
      {reviews && (
        <>
          <WriteReview
            user={user}
            alreadyReviewed={reviews.some((review) => review.user_id === user?.user_id)}
            onSubmit={postReview}
          />
          {reviews.length === 0 ? (
            <p className="mt-4 text-muted">No reviews yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {reviews.map((review) => (
                <li key={review.review_id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">
                      {review.first_name} {review.last_name.charAt(0)}.
                      {user?.user_id === review.user_id && <span className="ml-2 text-xs font-normal text-muted">(you)</span>}
                    </h3>
                    <time dateTime={review.created_at} className="text-xs text-muted">{formatDate(review.created_at)}</time>
                  </div>
                  <div className="mt-1"><Stars rating={review.rating} /></div>
                  {review.comment && <p className="mt-2 text-sm wrap-anywhere">{review.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}
