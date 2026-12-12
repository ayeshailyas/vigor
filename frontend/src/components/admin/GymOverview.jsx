import { Link } from "react-router-dom";
import Card from "../Card";
import { mockGyms } from "../../data/mockGyms";
import { entityName, isOpen } from "../../utils/adminData";

export default function GymOverview({ requests, reviews }) {
  const rows = mockGyms
    .map((gym) => {
      const gymReviews = reviews.filter((review) => review.gym_id === gym.gym_id);
      const average = gymReviews.length
        ? gymReviews.reduce((sum, review) => sum + review.rating, 0) / gymReviews.length
        : null;
      const openReports = requests.filter((request) => request.gym_id === gym.gym_id && isOpen(request)).length;
      return { ...gym, average, reviewCount: gymReviews.length, openReports };
    })
    // Gyms needing the most attention first.
    .sort((a, b) => b.openReports - a.openReports);

  return (
    <Card>
      <h2 className="text-xl font-bold text-primary">Gyms</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted">
            <tr>
              <th className="py-2 pr-4 font-medium">Gym</th>
              <th className="py-2 pr-4 font-medium">Managed by</th>
              <th className="py-2 pr-4 font-medium">Rating</th>
              <th className="py-2 pr-4 font-medium">Reviews</th>
              <th className="py-2 font-medium">Open reports</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((gym) => (
              <tr key={gym.gym_id}>
                <td className="py-3 pr-4">
                  <Link to={`/gyms/${gym.gym_id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                    {gym.gym_name}
                  </Link>
                  <p className="text-xs text-muted">{gym.address}</p>
                </td>
                <td className="py-3 pr-4">{entityName(gym.entity_id)}</td>
                <td className="py-3 pr-4">{gym.average === null ? "—" : `${gym.average.toFixed(1)} ★`}</td>
                <td className="py-3 pr-4">{gym.reviewCount}</td>
                <td className={`py-3 font-semibold ${gym.openReports > 0 ? "text-danger" : "text-success"}`}>
                  {gym.openReports}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}