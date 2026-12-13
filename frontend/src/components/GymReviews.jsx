import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Lock, Star } from "lucide-react";
import Button from "./Button";
import Card from "./Card";
import { useAuth } from "../context/auth";
import { canWriteReviews, reviewPlan } from "../data/mockPlans";
import { mockUsers } from "../data/mockUsers";
import { loginState } from "../utils/authRedirect";

const MAX_COMMENT = 1000;
const ratingLabels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

function Stars({ rating, size = "h-4 w-4" }) {
  return (
    <span className="flex" aria-label={`${rating} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={`${size} ${value <= Math.round(rating) ? "fill-warning text-warning" : "text-border"}`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  const shown = hovered || value;

  return (
    <fieldset>
      <legend className="text-sm font-medium">Your rating</legend>
      <div className="mt-1 flex items-center gap-3">
        <div className="flex" onMouseLeave={() => setHovered(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <label key={star} className="cursor-pointer p-0.5" onMouseEnter={() => setHovered(star)}>
              <input
                type="radio"
                name="rating"
                value={star}
                checked={value === star}
                onChange={() => onChange(star)}
                className="peer sr-only"
              />
              <Star
                className={`h-7 w-7 rounded transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary ${
                  star <= shown ? "fill-warning text-warning" : "text-border"
                }`}
                aria-hidden="true"
              />
              <span className="sr-only">{star} star{star > 1 ? "s" : ""}</span>
            </label>
          ))}
        </div>
        <span className="text-sm text-muted">{ratingLabels[shown]}</span>
      </div>
    </fieldset>
  );
}

function ReviewForm({ onSubmit }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    if (!rating) {
      setError("Pick a star rating.");
      return;
    }
    onSubmit({ rating, comment: comment.trim() || null });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 grid gap-3 rounded-lg bg-background p-4">
      <StarPicker value={rating} onChange={(value) => { setRating(value); setError(""); }} />
      <label className="grid gap-1 text-sm font-medium">
        Your review <span className="font-normal text-muted">(optional)</span>
        <textarea
          rows={3}
          maxLength={MAX_COMMENT}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="How was the equipment, space, and upkeep?"
          className="rounded-lg border border-border bg-surface px-3 py-2 font-normal outline-none focus:ring-2 focus:ring-primary"
        />
        <span className="text-right text-xs font-normal text-muted">{comment.length}/{MAX_COMMENT}</span>
      </label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button type="submit" className="justify-self-start">Post review</Button>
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

  if (!canWriteReviews(user.plan_id)) {
    return (
      <div className="mt-4 flex items-start gap-3 rounded-lg border border-secondary/40 bg-green-50 p-4 text-sm">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          Writing reviews is part of <strong>{reviewPlan.name}</strong> and above.{" "}
          <Link to="/pricing" className="font-semibold text-primary underline">See plans</Link>
        </p>
      </div>
    );
  }

  if (alreadyReviewed) {
    return <p className="mt-4 text-sm text-muted">You've reviewed this gym. Thanks for sharing!</p>;
  }

  return <ReviewForm onSubmit={onSubmit} />;
}

export default function GymReviews({ gym, reviews, onAddReview }) {
  const { user } = useAuth();
  const gymReviews = reviews
    .filter((review) => review.gym_id === gym.gym_id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const average = gymReviews.length
    ? gymReviews.reduce((sum, review) => sum + review.rating, 0) / gymReviews.length
    : 0;
  const alreadyReviewed = Boolean(user) && gymReviews.some((review) => review.user_id === user.user_id);

  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-primary">Reviews</h2>
        {gymReviews.length > 0 && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-lg font-bold">{average.toFixed(1)}</span>
            <Stars rating={average} />
            <span className="text-muted">({gymReviews.length})</span>
          </div>
        )}
      </div>

      <WriteReview
        user={user}
        alreadyReviewed={alreadyReviewed}
        onSubmit={(review) => onAddReview({ ...review, gym_id: gym.gym_id, user_id: user.user_id })}
      />

      {gymReviews.length === 0 ? (
        <p className="mt-4 text-muted">No reviews yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {gymReviews.map((review) => {
            const author = mockUsers.find((item) => item.user_id === review.user_id);
            const isMine = user?.user_id === review.user_id;
            return (
              <li key={review.review_id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">
                    {author ? `${author.first_name} ${author.last_name.charAt(0)}.` : "Vigor member"}
                    {isMine && <span className="ml-2 text-xs font-normal text-muted">(you)</span>}
                  </h3>
                  <time dateTime={review.created_at} className="text-xs text-muted">
                    {new Date(review.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                  </time>
                </div>
                <div className="mt-1"><Stars rating={review.rating} /></div>
                {review.comment && <p className="mt-2 text-sm">{review.comment}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
