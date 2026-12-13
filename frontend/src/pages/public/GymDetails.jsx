import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import Card from "../../components/Card";
import EquipmentReportForm from "../../components/EquipmentReportForm";
import LoadingSpinner from "../../components/LoadingSpinner";
import { mockEquipmentTypes } from "../../data/mockEquipmentTypes";
import { mockGyms } from "../../data/mockGyms";
import { mockInventory } from "../../data/mockInventory";
import GymReviews from "../../components/GymReviews";
import { api } from "../../services/api";

export default function GymDetails({ requests, onReport, reviews, onAddReview }) {
  const { id } = useParams();
  const { state } = useLocation();
  // { id, gym, equipment } from the API, or { id } alone when it couldn't be loaded.
  const [loaded, setLoaded] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const path = `/api/gyms/${encodeURIComponent(id)}`;
    Promise.all([path, `${path}/inventory`].map((url) => api.get(url, { signal: controller.signal })))
      .then(([gym, equipment]) => setLoaded({ id, gym, equipment }))
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ id });
      });
    return () => controller.abort();
  }, [id]);

  const isLoading = loaded?.id !== id;
  const live = isLoading ? null : loaded;
  // Show the gym passed from Explore Gyms right away; use sample data if the API is down.
  const passedGym = String(state?.gym?.gym_id) === id ? state.gym : null;
  const gym = live?.gym ?? passedGym ?? (isLoading ? null : mockGyms.find((item) => String(item.gym_id) === id));
  const gymList = state?.gymSearch ? `/gyms?${state.gymSearch}` : "/gyms";
  const sampleEquipment = mockEquipmentTypes.filter((type) => !passedGym && mockInventory.some(
    (item) => item.gym_id === gym?.gym_id && item.equipment_type_id === type.equipment_type_id,
  ));
  const equipment = live?.equipment ?? (isLoading ? [] : sampleEquipment);

  if (!gym && isLoading) return <LoadingSpinner />;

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
              {isLoading ? <LoadingSpinner /> : equipment.length === 0 ? <p className="mt-3 text-muted">Equipment details haven’t been added yet.</p> : (
                <ul className="mt-2 divide-y divide-border">
                  {equipment.map((type) => (
                    <li key={type.equipment_type_id} className="py-3">
                      <h3 className="font-semibold">{type.equipment_name}</h3>
                      <p className="mt-1 text-sm text-muted">
                        {type.description ?? `${type.quantity} available · ${type.condition_status}`}
                      </p>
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

            <GymReviews gym={gym} reviews={reviews} onAddReview={onAddReview} />
          </div>
          <EquipmentReportForm key={gym.gym_id} gym={gym} equipment={equipment} isLive={Boolean(live?.gym)} onReport={onReport} />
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
