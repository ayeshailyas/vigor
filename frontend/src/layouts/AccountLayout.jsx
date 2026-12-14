import { useCallback, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Button from "../components/Button";
import ErrorMessage from "../components/ErrorMessage";
import LoadingSpinner from "../components/LoadingSpinner";
import { settingsPath, useAuth } from "../context/auth";
import { api } from "../services/api";

async function loadAccount() {
  const [checkins, reviews, requests] = await Promise.all(
    ["checkins", "reviews", "maintenance-requests"].map((name) => api.get(`/api/users/me/${name}`)),
  );
  return { checkins, reviews, requests };
}

// Members' own pages, which the main menu links to. It loads the data once; pages
// read it, and refresh it after a change, through useOutletContext().
export default function AccountLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [{ data, error }, setState] = useState({ data: null, error: "" });
  const isMember = user.role === "Member";
  const isSettings = pathname === settingsPath(user);

  const reload = useCallback(() => (
    loadAccount().then(
      (next) => setState({ data: next, error: "" }),
      (failure) => setState((current) => ({ ...current, error: failure.message })),
    )
  ), []);

  useEffect(() => {
    if (isMember) reload();
  }, [isMember, reload]);

  // Staff and admins have their settings in their dashboard.
  if (!isMember) return <Navigate to={settingsPath(user)} replace />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      {error && !isSettings && (
        <div className="mb-6 grid justify-items-start gap-3">
          <ErrorMessage message={error} />
          <Button variant="outline" onClick={reload}>Try again</Button>
        </div>
      )}
      {data || isSettings ? <Outlet context={{ data, reload }} /> : !error && <LoadingSpinner />}
    </div>
  );
}
