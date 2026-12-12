import Card from "../Card";
import { formatDate, gymName } from "../../utils/adminData";

export default function RecentActivity({ requests, reviews }) {
  const items = [
    ...requests.map((request) => ({
      id: `request-${request.request_id}`,
      date: request.submitted_at,
      label: "Report",
      text: `${gymName(request.gym_id)}: ${request.description}`,
    })),
    ...reviews.map((review) => ({
      id: `review-${review.review_id}`,
      date: review.created_at,
      label: "Review",
      text: `${review.rating}★ for ${gymName(review.gym_id)}`,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  return (
    <Card>
      <h2 className="text-xl font-bold text-primary">Recent activity</h2>
      <ul className="mt-4 divide-y divide-border">
        {items.map((item) => (
          <li key={item.id} className="py-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{item.label}</span>
              <span className="text-xs text-muted">{formatDate(item.date)}</span>
            </div>
            <p className="mt-1 text-muted">{item.text}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}