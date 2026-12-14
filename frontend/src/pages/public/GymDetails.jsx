import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import Button from "../../components/Button";
import ErrorMessage from "../../components/ErrorMessage";
import LoadingSpinner from "../../components/LoadingSpinner";
import GymEquipment from "../../components/gym-page/GymEquipment";
import GymInfo from "../../components/gym-page/GymInfo";
import GymRequests from "../../components/gym-page/GymRequests";
import GymReviews from "../../components/gym-page/GymReviews";
import { api } from "../../services/api";
import { usePageTitle } from "../../utils/usePageTitle";

function Gym({ id, passedGym }) {
  // Shows the gym passed from Explore Gyms right away, then the full details.
  const [gym, setGym] = useState(passedGym);
  const [gymError, setGymError] = useState(null);
  const [equipment, setEquipment] = useState(null);
  const [{ requests, requestsError }, setRequests] = useState({ requests: null, requestsError: "" });
  const path = `/api/gyms/${encodeURIComponent(id)}`;

  const loadGym = useCallback((signal) => (
    Promise.all([api.get(path, { signal }), api.get(`${path}/inventory`, { signal })]).then(
      ([nextGym, nextEquipment]) => {
        setGym(nextGym);
        setEquipment(nextEquipment);
        setGymError(null);
      },
      (failure) => {
        if (!signal?.aborted) setGymError(failure);
      },
    )
  ), [path]);

  const loadRequests = useCallback((signal) => (
    api.get(`${path}/maintenance-requests`, { signal }).then(
      (next) => setRequests({ requests: next, requestsError: "" }),
      (failure) => {
        if (!signal?.aborted) setRequests((current) => ({ ...current, requestsError: failure.message }));
      },
    )
  ), [path]);

  useEffect(() => {
    const controller = new AbortController();
    loadGym(controller.signal);
    loadRequests(controller.signal);
    return () => controller.abort();
  }, [loadGym, loadRequests]);

  const notFound = gymError?.status === 404 || gymError?.status === 422;
  usePageTitle(notFound ? "Gym not found" : gym?.gym_name ?? "Gym");

  if (notFound) {
    return (
      <>
        <h1 className="mt-4 text-3xl font-bold text-primary">Gym not found</h1>
        <p className="mt-2 text-muted">Open the gym listings to find a location.</p>
      </>
    );
  }

  return (
    <>
      {gymError && (
        <div className="mt-4 grid justify-items-start gap-3">
          <ErrorMessage message={`Couldn't load this gym. ${gymError.message}`} />
          <Button variant="outline" onClick={() => { loadGym(); loadRequests(); }}>Try again</Button>
        </div>
      )}
      {!gym && !gymError && <LoadingSpinner />}
      {gym && (
        <>
          {gym.is_active === 0 && (
            <p role="status" className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 font-medium">This gym is closed right now.</p>
          )}
          <GymInfo gym={gym} />
          {(equipment || !gymError) && (
            <div className="mt-5 grid gap-5">
              <GymEquipment equipment={equipment} requests={requests ?? []} />
              <GymReviews gym={gym} onChange={loadGym} />
              <GymRequests gym={gym} equipment={equipment} requests={requests} error={requestsError} onChange={loadRequests} />
            </div>
          )}
        </>
      )}
    </>
  );
}

export default function GymDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  const passedGym = String(state?.gym?.gym_id) === id ? state.gym : null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
      <Link to={state?.gymSearch ? `/gyms?${state.gymSearch}` : "/gyms"} state={{ returning: true }} className="font-semibold text-primary underline">
        Back to gym listings
      </Link>
      <Gym key={id} id={id} passedGym={passedGym} />
    </section>
  );
}
