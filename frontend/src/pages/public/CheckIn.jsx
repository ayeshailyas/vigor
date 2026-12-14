import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CircleCheck, MapPin } from "lucide-react";
import Button from "../../components/Button";
import Card from "../../components/Card";
import ErrorMessage from "../../components/ErrorMessage";
import LoadingSpinner from "../../components/LoadingSpinner";
import { useAuth } from "../../context/auth";
import { api } from "../../services/api";
import { loginState } from "../../utils/authRedirect";
import { usePageTitle } from "../../utils/usePageTitle";

const linkButton = "block rounded-lg px-5 py-3 text-center font-medium";

// Opened by scanning a gym's QR code. Checking in takes a tap, so reopening the
// page later doesn't add a visit.
export default function CheckIn() {
  const { id } = useParams();
  const { user, status } = useAuth();
  const location = useLocation();
  const [{ gym, error }, setLoaded] = useState({ gym: null, error: null });
  const [busy, setBusy] = useState(false);
  // { done: true }, { done: true, earlier: true }, or { error }
  const [result, setResult] = useState({});
  usePageTitle(gym ? `Check in at ${gym.gym_name}` : "Check in");

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/api/gyms/${encodeURIComponent(id)}`, { signal: controller.signal }).then(
      (found) => setLoaded({ gym: found, error: null }),
      (failure) => {
        if (!controller.signal.aborted) setLoaded({ gym: null, error: failure });
      },
    );
    return () => controller.abort();
  }, [id]);

  async function checkIn() {
    setBusy(true);
    setResult({});
    try {
      await api.post(`/api/gyms/${gym.gym_id}/checkins`);
      setResult({ done: true });
    } catch (failure) {
      setResult(failure.status === 409 ? { done: true, earlier: true } : { error: failure.message });
    }
    setBusy(false);
  }

  function renderAction() {
    if (!gym.is_active) return <p className="text-muted">This gym is closed right now, so you can't check in.</p>;

    if (!user) {
      return (
        <>
          <p className="text-muted">Log in or create a free account to check in and keep track of your visits.</p>
          <Link to="/login" state={loginState(location)} className={`${linkButton} bg-primary text-white hover:bg-primary-hover`}>Log in</Link>
          <Link to="/register" state={loginState(location)} className={`${linkButton} border border-primary text-primary hover:bg-green-50`}>Create account</Link>
        </>
      );
    }

    if (user.role !== "Member") return <p className="text-muted">Only member accounts can check in.</p>;

    if (result.done) {
      return (
        <>
          <p role="status" className="flex items-center justify-center gap-2 text-lg font-semibold text-primary">
            <CircleCheck className="h-6 w-6 shrink-0" aria-hidden="true" />
            {result.earlier ? "You've already checked in" : "You're checked in"}
          </p>
          <p className="text-muted">
            {result.earlier ? "You can check in here again an hour after your last one." : "Have a great workout!"}
          </p>
          <Link to="/account" className={`${linkButton} bg-primary text-white hover:bg-primary-hover`}>See your activity</Link>
        </>
      );
    }

    return (
      <>
        {result.error && <ErrorMessage message={result.error} />}
        <Button onClick={checkIn} disabled={busy} className="py-4 text-lg">{busy ? "Checking in…" : "Check in"}</Button>
      </>
    );
  }

  if (status === "loading" || (!gym && !error)) return <LoadingSpinner />;

  return (
    <section className="mx-auto max-w-md px-4 py-8 sm:py-16">
      <Card className="grid gap-4 text-center">
        {gym ? (
          <>
            <MapPin className="h-10 w-10 justify-self-center text-primary" aria-hidden="true" />
            <div>
              <h1 className="text-2xl font-bold text-primary wrap-anywhere">{gym.gym_name}</h1>
              <p className="mt-1 text-sm text-muted">{gym.address}</p>
            </div>
            {renderAction()}
            <Link to={`/gyms/${gym.gym_id}`} className="font-semibold text-primary underline">See gym details</Link>
          </>
        ) : error.status === 404 || error.status === 422 ? (
          <>
            <h1 className="text-2xl font-bold text-primary">Gym not found</h1>
            <p className="text-muted">This QR code doesn't match a gym on Vigor.</p>
            <Link to="/gyms" className="font-semibold text-primary underline">Explore gyms</Link>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-primary">Couldn't open this gym</h1>
            <p className="text-muted">{error.message}</p>
            <Button onClick={() => window.location.reload()}>Try again</Button>
          </>
        )}
      </Card>
    </section>
  );
}
