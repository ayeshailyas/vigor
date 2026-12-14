import { Star } from "lucide-react";

export default function GymRating({ gym }) {
  if (!(gym.total_reviews > 0)) return <span className="text-muted">No reviews yet</span>;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <Star className="h-4 w-4 fill-warning text-warning" aria-hidden="true" />
      <strong>{Number(gym.average_rating).toFixed(1)}</strong>
      <span className="text-muted">({gym.total_reviews})</span>
      <span className="sr-only">average rating and number of reviews</span>
    </span>
  );
}
