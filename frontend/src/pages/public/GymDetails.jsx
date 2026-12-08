import { Link, useLocation, useParams } from "react-router-dom";
import Card from "../../components/Card";
import EquipmentReportForm from "../../components/EquipmentReportForm";
import { mockEquipmentTypes } from "../../data/mockEquipmentTypes";
import { mockGyms } from "../../data/mockGyms";
import { mockInventory } from "../../data/mockInventory";
import { mockReviews } from "../../data/mockReviews";
import { mockUsers } from "../../data/mockUsers";

export default function GymDetails({ requests, onReport }) {
  const { id } = useParams();
  const { state } = useLocation();
  const gym = mockGyms.find((item) => String(item.gym_id) === id);
  const gymList = state?.gymSearch ? `/gyms?${state.gymSearch}` : "/gyms";
  const equipment = mockEquipmentTypes.filter((type) => mockInventory.some(
    (item) => item.gym_id === gym?.gym_id && item.equipment_type_id === type.equipment_type_id,
  ));
  const reviews = mockReviews.filter((review) => review.gym_id === gym?.gym_id);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-16">
      <Link to={gymList} className="font-semibold text-primary underline">Back to gym listings</Link>
      {gym ? (
        <>
          <h1 className="mt-4 text-4xl font-bold text-primary">{gym.gym_name}</h1>
          <p className="mt-2 text-muted">{gym.address}</p>
          <p className="mt-2">{gym.accessibility_info}</p>

          <div className="mt-8 grid items-start gap-5 md:grid-cols-2">
            <Card>
              <h2 className="text-xl font-bold text-primary">Equipment</h2>
              {equipment.length === 0 ? <p className="mt-3 text-muted">Equipment details haven’t been added yet.</p> : (
                <ul className="mt-2 divide-y divide-border">
                  {equipment.map((type) => (
                    <li key={type.equipment_type_id} className="py-3">
                      <h3 className="font-semibold">{type.equipment_name}</h3>
                      <p className="mt-1 text-sm text-muted">{type.description}</p>
                      {requests.filter((request) => (
                        request.gym_id === gym.gym_id &&
                        request.equipment_type_id === type.equipment_type_id &&
                        request.request_status !== "Resolved"
                      )).map((request) => (
                        <p key={request.request_id} className="mt-2 text-sm">
                          <span className="font-medium">Reported issue</span> · {request.description}
                        </p>
                      ))}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <h2 className="text-xl font-bold text-primary">Reviews</h2>
              {reviews.length === 0 ? <p className="mt-3 text-muted">No reviews yet.</p> : (
                <ul className="mt-2 divide-y divide-border">
                  {reviews.map((review) => {
                    const author = mockUsers.find((user) => user.user_id === review.user_id);
                    return (
                      <li key={review.review_id} className="py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-semibold">{author ? `${author.first_name} ${author.last_name}` : "Vigor member"}</h3>
                          <span className="text-sm font-medium text-primary">{review.rating} out of 5</span>
                        </div>
                        <p className="mt-1 text-sm">{review.comment}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
          <EquipmentReportForm key={gym.gym_id} gym={gym} equipment={equipment} onReport={onReport} />
        </>
      ) : (
        <>
          <h1 className="mt-4 text-3xl font-bold text-primary">Gym not found</h1>
          <p className="mt-2 text-muted">Open the gym listings to find a location.</p>
        </>
      )}
    </section>
  );
}
