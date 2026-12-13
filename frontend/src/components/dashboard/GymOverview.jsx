import { Link } from "react-router-dom";
import Card from "../Card";
import Table from "./Table";
import { isOpen } from "../../utils/format";

export default function GymOverview({ gyms, entities, requests }) {
  const rows = gyms
    .map((gym) => ({
      ...gym,
      entityName: entities.find((entity) => entity.entity_id === gym.entity_id)?.entity_name ?? "—",
      openReports: requests.filter((request) => request.gym_id === gym.gym_id && isOpen(request)).length,
    }))
    // Gyms needing the most attention first.
    .sort((a, b) => b.openReports - a.openReports);

  return (
    <Card>
      <h2 className="text-xl font-bold text-primary">Gyms</h2>
      <Table headers={["Gym", "Managed by", "Rating", "Reviews", "Open reports"]} empty="No active gyms yet.">
        {rows.map((gym) => (
          <tr key={gym.gym_id}>
            <td>
              <Link to={`/gyms/${gym.gym_id}`} state={{ gym }} className="font-medium text-primary underline-offset-4 hover:underline">
                {gym.gym_name}
              </Link>
              <p className="text-xs text-muted">{gym.address}</p>
            </td>
            <td>{gym.entityName}</td>
            <td>{gym.average_rating === null ? "—" : `${Number(gym.average_rating).toFixed(1)} ★`}</td>
            <td>{gym.total_reviews}</td>
            <td className={`font-semibold ${gym.openReports > 0 ? "text-danger" : "text-success"}`}>{gym.openReports}</td>
          </tr>
        ))}
      </Table>
    </Card>
  );
}
