import { useCallback, useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { CalendarCheck, Settings, Star, Wrench } from "lucide-react";
import Button from "../components/Button";
import ErrorMessage from "../components/ErrorMessage";
import LoadingSpinner from "../components/LoadingSpinner";
import { useAuth } from "../context/auth";
import { api } from "../services/api";
import { formatMonth, isOpen } from "../utils/format";

const SETTINGS = "/account/settings";

const links = [
  { to: "/account", label: "Activity", icon: CalendarCheck, end: true },
  { to: "/account/reviews", label: "Reviews", icon: Star },
  { to: "/account/requests", label: "Requests", icon: Wrench },
  { to: SETTINGS, label: "Settings", icon: Settings },
];

async function loadAccount() {
  const [checkins, reviews, requests] = await Promise.all(
    ["checkins", "reviews", "maintenance-requests"].map((name) => api.get(`/api/users/me/${name}`)),
  );
  return { checkins, reviews, requests };
}

// The member's own area. It loads the data once; pages read it, and refresh it
// after a change, through useOutletContext(). Staff and admins only have Settings.
export default function AccountLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [{ data, error }, setState] = useState({ data: null, error: "" });
  const isMember = user.role === "Member";
  const isSettings = pathname === SETTINGS;

  const reload = useCallback(() => (
    loadAccount().then(
      (next) => setState({ data: next, error: "" }),
      (failure) => setState((current) => ({ ...current, error: failure.message })),
    )
  ), []);

  useEffect(() => {
    if (isMember) reload();
  }, [isMember, reload]);

  if (!isMember && !isSettings) return <Navigate to={SETTINGS} replace />;

  const openRequests = data?.requests.filter(isOpen).length ?? 0;
  // Tabs with the icon on top on phones and tablets, a side menu on larger screens.
  const linkStyle = ({ isActive }) =>
    `relative flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-xs font-medium transition-colors sm:text-sm lg:flex-row lg:gap-3 lg:px-3 ${
      isActive ? "bg-primary text-white" : "text-muted hover:bg-green-50 hover:text-primary"
    }`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:flex lg:gap-10 lg:py-12">
      <aside className="lg:w-48 lg:shrink-0">
        <p className="text-lg font-bold wrap-anywhere">{user.first_name} {user.last_name}</p>
        <p className="text-sm text-muted wrap-anywhere">{user.email}</p>
        <p className="mt-1 text-sm text-muted">Joined {formatMonth(user.created_at)}</p>
        {isMember && (
          <nav aria-label="Account" className="mt-4 grid grid-cols-4 gap-1 rounded-xl border border-border bg-surface p-1 lg:grid-cols-1 lg:border-0 lg:bg-transparent lg:p-0">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={linkStyle}>
                <Icon className="h-5 w-5 shrink-0 lg:h-4 lg:w-4" aria-hidden="true" />
                {label}
                {to === "/account/requests" && openRequests > 0 && (
                  <span className="absolute right-1 top-1 min-w-5 rounded-full bg-amber-100 px-1.5 text-center text-xs font-semibold leading-5 text-amber-800 sm:right-1/4 lg:static lg:ml-auto">
                    {openRequests}<span className="sr-only"> open</span>
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        )}
      </aside>

      <div className="mt-6 min-w-0 flex-1 lg:mt-0">
        {error && !isSettings && (
          <div className="mb-6 grid justify-items-start gap-3">
            <ErrorMessage message={error} />
            <Button variant="outline" onClick={reload}>Try again</Button>
          </div>
        )}
        {data || isSettings ? <Outlet context={{ data, reload }} /> : !error && <LoadingSpinner />}
      </div>
    </div>
  );
}
