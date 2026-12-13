import { useState } from "react";
import { Star } from "lucide-react";

const MAX_COMMENT = 1000;
const ratingLabels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  const shown = hovered || value;

  return (
    <fieldset>
      <legend className="text-sm font-medium">Your rating</legend>
      <div className="mt-1 flex items-center gap-3">
        <div className="flex" onMouseLeave={() => setHovered(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <label key={star} className="relative cursor-pointer p-0.5" onMouseEnter={() => setHovered(star)}>
              <input
                type="radio"
                name="rating"
                value={star}
                checked={value === star}
                onChange={() => onChange(star)}
                className="peer sr-only"
              />
              <Star
                className={`h-8 w-8 rounded transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary ${
                  star <= shown ? "fill-warning text-warning" : "text-border"
                }`}
                aria-hidden="true"
              />
              <span className="sr-only">{star} star{star > 1 ? "s" : ""}</span>
            </label>
          ))}
        </div>
        <span className="whitespace-nowrap text-sm text-muted">{ratingLabels[shown]}</span>
      </div>
    </fieldset>
  );
}

// The `rating` and `comment` fields, for writing a review and for editing one.
export default function ReviewFields({ review }) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? "");

  return (
    <>
      <StarPicker value={rating} onChange={setRating} />
      <label className="grid gap-1 text-sm font-medium">
        <span>Your review <span className="font-normal text-muted">(optional)</span></span>
        <textarea
          name="comment"
          rows={3}
          maxLength={MAX_COMMENT}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="How was the equipment, space, and upkeep?"
          className="rounded-lg border border-border bg-surface px-3 py-2 text-base font-normal outline-none focus:ring-2 focus:ring-primary sm:text-sm"
        />
        <span className="text-right text-xs font-normal text-muted">{comment.length}/{MAX_COMMENT}</span>
      </label>
    </>
  );
}
