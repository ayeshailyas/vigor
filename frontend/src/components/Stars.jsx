import { Star } from "lucide-react";

export default function Stars({ rating, size = "h-4 w-4" }) {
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
