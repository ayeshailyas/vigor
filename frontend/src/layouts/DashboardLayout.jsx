import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, LogOut } from "lucide-react";
import Button from "../components/Button";
import ErrorMessage from "../components/ErrorMessage";
import LoadingSpinner from "../components/LoadingSpinner";
import { useAuth } from "../context/auth";

// Shared shell for the admin and employee dashboards. It loads the data once;
// pages read it, and refresh it after a change, through useOutletContext().
// When the data has `locked` set, LockedDialog explains why, and `lockedTo` is the
// only page that opens. Without a `lockedTo`, nothing opens.
export default function DashboardLayout({ title, links, load, lockedTo, LockedDialog }) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const entityId = user.entity_id;
  const [{ data, error }, setState] = useState({ data: null, error: null });

  const reload = useCallback(async () => {
    try {
      const next = await load(entityId);
      setState({ data: next, error: null });
    } catch (failure) {
      setState((current) => ({ ...current, error: failure }));
    }
  }, [load, entityId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const linkStyle = ({ isActive }) =>
    `flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? "bg-white/15 text-white" : "text-green-100 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="min-h-screen lg:flex">
      <aside className="bg-primary text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col">
        <div className="flex items-center justify-between gap-4 px-5 pt-5 lg:block lg:pb-4">
          <div>
            <Link to="/" className="text-2xl font-bold">Vigor</Link>
            <p className="text-sm text-green-200">{title}</p>
          </div>
          <button type="button" onClick={logout} className="text-sm font-medium text-green-100 hover:text-white lg:hidden">
            Log out
          </button>
        </div>

        <nav aria-label={title} className="flex gap-1 overflow-x-auto px-3 py-3 lg:flex-1 lg:flex-col">
          {(data?.locked ? links.filter((link) => link.to === lockedTo) : links).map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkStyle}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-white/15 p-5 text-sm lg:block">
          <Link to="/account" className="font-semibold hover:underline">{user.first_name} {user.last_name}</Link>
          <p className="truncate text-green-200">{data?.entity?.entity_name ?? user.email}</p>
          <div className="mt-4 grid gap-2 text-green-100">
            <Link to="/" className="flex items-center gap-2 hover:text-white">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to site
            </Link>
            <button type="button" onClick={logout} className="flex items-center gap-2 text-left hover:text-white">
              <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 lg:p-8">
        <div className="mx-auto max-w-6xl">
          {error && (
            <div className="mb-6 grid justify-items-start gap-3">
              <ErrorMessage
                message={error.status
                  ? `Couldn't load the latest data: ${error.message}`
                  : "Couldn't reach the server. Check that the backend is running."}
              />
              <Button variant="outline" onClick={reload}>Try again</Button>
            </div>
          )}
          {!data && !error && <LoadingSpinner />}
          {data && (data.locked && pathname !== lockedTo
            ? lockedTo && <Navigate to={lockedTo} replace />
            : <Outlet context={{ data, reload }} />)}
          {data?.locked && <LockedDialog data={data} />}
        </div>
      </main>
    </div>
  );
}
