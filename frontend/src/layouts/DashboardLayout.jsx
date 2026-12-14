import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu as MenuIcon, X } from "lucide-react";
import AccountMenu from "../components/AccountMenu";
import Button from "../components/Button";
import ErrorMessage from "../components/ErrorMessage";
import LoadingSpinner from "../components/LoadingSpinner";
import SkipLink from "../components/SkipLink";
import { dashboardPath, settingsPath, useAuth } from "../context/auth";
import { contactEmail } from "../data/siteInfo";
import { useScrollOnNavigate } from "../utils/useScrollOnNavigate";

function Logo({ title, onNavigate }) {
  const { user } = useAuth();
  return (
    <Link to={dashboardPath(user)} onClick={onNavigate} className="block min-w-0">
      <span className="block text-2xl font-bold">Vigor</span>
      <span className="block truncate text-sm text-green-200">{title}</span>
    </Link>
  );
}

function Menu({ title, groups, counts, onNavigate }) {
  const linkStyle = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? "bg-white/15 text-white" : "text-green-100 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <nav aria-label={title} className="grid content-start gap-4">
      {groups.map(({ label, links }) => (
        <div key={links[0].to}>
          {label && <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-green-200">{label}</p>}
          <ul className="grid gap-1">
            {links.map(({ to, label: name, icon: Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} onClick={onNavigate} className={linkStyle}>
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> {name}
                  {counts?.[to] > 0 && (
                    <span className="ml-auto min-w-5 rounded-full bg-amber-300 px-1.5 text-center text-xs font-bold leading-5 text-amber-950">
                      {counts[to]}<span className="sr-only"> {counts[to] === 1 ? "needs" : "need"} attention</span>
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

// The same menu on phones and tablets, sliding over the page.
function MenuDrawer({ title, groups, counts }) {
  const drawer = useRef(null);
  const close = () => drawer.current.close();

  return (
    <>
      <button type="button" onClick={() => drawer.current.showModal()} aria-label="Open menu" className="rounded-lg p-2 hover:bg-white/10">
        <MenuIcon className="h-6 w-6" aria-hidden="true" />
      </button>
      <dialog
        ref={drawer} aria-label="Menu"
        // Only the backdrop counts as the dialog itself; the rest is inside the div.
        onClick={(event) => event.target === drawer.current && close()}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-primary text-white backdrop:bg-black/50"
      >
        <div className="min-h-full p-4">
          <div className="mb-5 flex items-start justify-between gap-3 px-3">
            <Logo title={title} onNavigate={close} />
            <button type="button" onClick={close} aria-label="Close menu" className="rounded-lg p-1.5 hover:bg-white/10">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <Menu title={title} groups={groups} counts={counts} onNavigate={close} />
        </div>
      </dialog>
    </>
  );
}

// Shared shell for the admin, manager, and staff dashboards. `groups` is the menu: lists of
// links with an optional label. The shell loads the data once; pages read it, and
// refresh it after a change, through useOutletContext().
// `getCounts` turns the data into numbers to show in the menu, by path.
// When the data has `locked` set, LockedDialog explains why, and `lockedTo` is the
// only page that opens besides Settings. Without a `lockedTo`, only Settings opens.
export default function DashboardLayout({ title, groups, load, getCounts, lockedTo, LockedDialog }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isSettings = pathname === settingsPath(user);
  const entityId = user.entity_id;
  const email = contactEmail(user);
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

  useScrollOnNavigate();

  const counts = data && getCounts?.(data);
  const openGroups = data?.locked
    ? groups.map((group) => ({ ...group, links: group.links.filter((link) => link.to === lockedTo) })).filter(({ links }) => links.length > 0)
    : groups;

  return (
    <div className="min-h-screen lg:flex">
      <SkipLink />

      {/* Phones and tablets */}
      <header className="sticky top-0 z-40 flex items-center gap-3 bg-primary px-3 py-2 text-white lg:hidden">
        <MenuDrawer title={title} groups={openGroups} counts={counts} />
        <div className="min-w-0 flex-1"><Logo title={title} /></div>
        <AccountMenu dark />
      </header>

      {/* Larger screens */}
      <aside className="hidden bg-primary text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col">
        <div className="px-6 pb-5 pt-5"><Logo title={title} /></div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3"><Menu title={title} groups={openGroups} counts={counts} /></div>
        <div className="border-t border-white/15 p-3">
          <AccountMenu dark up name={`${user.first_name} ${user.last_name}`} detail={data?.entity?.entity_name ?? user.email} />
        </div>
      </aside>

      <div className="flex min-h-[calc(100vh-4rem)] min-w-0 flex-1 flex-col lg:min-h-screen">
        <main id="content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 p-5 outline-none lg:p-8">
          {error && !isSettings && (
            <div className="mb-6 grid justify-items-start gap-3">
              <ErrorMessage
                message={error.status
                  ? `Couldn't load the latest data: ${error.message}`
                  : "Couldn't reach the server. Check that the backend is running."}
              />
              <Button variant="outline" onClick={reload}>Try again</Button>
            </div>
          )}
          {!data && !error && !isSettings && <LoadingSpinner />}
          {data?.locked && !isSettings && pathname !== lockedTo
            ? lockedTo && <Navigate to={lockedTo} replace />
            : (data || isSettings) && <Outlet context={{ data, reload }} />}
          {data?.locked && !isSettings && <LockedDialog data={data} />}
        </main>

        <footer className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-x-6 gap-y-1 px-5 pb-5 pt-2 text-xs text-muted lg:px-8">
          <p>© {new Date().getFullYear()} Vigor</p>
          <p>Need help? <a href={`mailto:${email}`} className="font-medium text-primary underline">{email}</a></p>
        </footer>
      </div>
    </div>
  );
}
