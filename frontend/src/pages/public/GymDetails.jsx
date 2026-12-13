import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Navigation, QrCode } from "lucide-react";
import Card from "../../components/Card";
import ErrorMessage from "../../components/ErrorMessage";
import EquipmentReportForm from "../../components/EquipmentReportForm";
import LoadingSpinner from "../../components/LoadingSpinner";
import GymReviews from "../../components/GymReviews";
import { api } from "../../services/api";
import { directionsUrl } from "../../utils/distance";

export default function GymDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  // { id, gym, equipment } from the API, or { id, error } when it couldn't be loaded.
  const [loaded, setLoaded] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const path = `/api/gyms/${encodeURIComponent(id)}`;
    Promise.all([path, `${path}/inventory`].map((url) => api.get(url, { signal: controller.signal })))
      .then(([gym, equipment]) => setLoaded({ id, gym, equipment }))
      .catch((error) => {
        if (!controller.signal.aborted) setLoaded({ id, error });
      });
    return () => controller.abort();
  }, [id]);

  const isLoading = loaded?.id !== id;
  const live = isLoading ? null : loaded;
  // Show the gym passed from the previous page right away.
  const passedGym = String(state?.gym?.gym_id) === id ? state.gym : null;
  const notFound = live?.error?.status === 404;
  const gym = notFound ? null : live?.gym ?? passedGym;
  const equipment = live?.equipment;
  const gymList = state?.gymSearch ? `/gyms?${state.gymSearch}` : "/gyms";

  if (!gym && isLoading) return <LoadingSpinner />;

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-16">
      <Link to={gymList} state={{ returning: true }} className="font-semibold text-primary underline">Back to gym listings</Link>
      {gym ? (
        <>
          <h1 className="mt-4 text-4xl font-bold text-primary">{gym.gym_name}</h1>
          <p className="mt-2 text-muted">{gym.address}</p>
          <a
            href={directionsUrl(gym)} target="_blank" rel="noreferrer"
            className="mt-2 inline-flex items-center gap-2 py-1 font-semibold text-primary underline-offset-4 hover:underline"
          >
            <Navigation className="h-4 w-4" aria-hidden="true" /> Get directions
            <span className="sr-only">in Google Maps (opens in a new tab)</span>
          </a>
          <p className="mt-2">{gym.accessibility_info}</p>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <QrCode className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            Working out here? Scan the QR code at the gym with your phone's camera to check in.
          </p>

          <div className="mt-8 grid items-start gap-5 md:grid-cols-2">
            <Card>
              <h2 className="text-xl font-bold text-primary">Equipment</h2>
              {isLoading && <LoadingSpinner />}
              {live?.error && <div className="mt-4"><ErrorMessage message="Couldn't load the equipment. Refresh the page to try again." /></div>}
              {equipment?.length === 0 && <p className="mt-3 text-muted">Equipment details haven’t been added yet.</p>}
              {equipment?.length > 0 && (
                <ul className="mt-2 divide-y divide-border">
                  {equipment.map((type) => (
                    <li key={type.equipment_type_id} className="py-3">
                      <h3 className="font-semibold">{type.equipment_name}</h3>
                      <p className="mt-1 text-sm text-muted">{type.quantity} available · {type.condition_status}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <GymReviews key={gym.gym_id} gymId={gym.gym_id} />
          </div>
          {equipment && <EquipmentReportForm key={gym.gym_id} gym={gym} equipment={equipment} />}
        </>
      ) : (
        <>
          <h1 className="mt-4 text-3xl font-bold text-primary">{notFound ? "Gym not found" : "Couldn't load this gym"}</h1>
          <p className="mt-2 text-muted">
            {notFound ? "Open the gym listings to find a location." : "Refresh the page to try again in a moment."}
          </p>
        </>
      )}
    </section>
  );
}
