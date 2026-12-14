import { Link, NavLink, useLocation } from "react-router-dom";
import AccountMenu from "./AccountMenu";
import { dashboardPath, useAuth } from "../context/auth";
import { memberLinks } from "../data/memberLinks";
import { landingPage, loginState } from "../utils/authRedirect";

const explore = { to: "/gyms", label: "Explore Gyms" };

// Home and For Cities advertise Vigor, so only visitors get links to them.
const visitorLinks = [{ to: "/", label: "Home", end: true }, explore, { to: "/for-cities", label: "For Cities" }];

function mainLinks(user, status) {
  // Until we know who this is, show only what everyone gets, so nothing flashes.
  if (status === "loading") return [explore];
  if (!user) return visitorLinks;
  // Nothing else opens until they replace their temporary password.
  if (user.must_change_password) return [];
  if (user.role === "Member") return [explore, ...memberLinks.map((link) => ({ ...link, isOwn: true }))];
  return [{ to: dashboardPath(user), label: "Dashboard" }, explore];
}

export default function Navbar() {
  const { user, status } = useAuth();
  const location = useLocation();
  const links = mainLinks(user, status);

  const linkStyle = ({ isActive }) =>
    `py-1 transition-colors ${isActive ? "font-semibold text-primary" : "text-muted hover:text-primary"}`;

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link to={user ? landingPage(user) : "/"} className="text-2xl font-bold text-primary">Vigor</Link>

        {/* Phones get the links on their own row, under the logo and account. */}
        {links.length > 0 && (
          <nav aria-label="Main" className="order-last flex w-full flex-wrap items-center gap-x-5 gap-y-1 text-sm sm:order-none sm:ml-auto sm:w-auto sm:gap-x-6 sm:text-base">
            {links.map(({ to, label, end, isOwn }) => (
              <NavLink key={to} to={to} end={end} className={linkStyle}>
                {/* Leaves "My" out on phones, where all four links have to fit. */}
                {isOwn && <span className="max-sm:hidden">My </span>}{label}
              </NavLink>
            ))}
          </nav>
        )}

        {/* Keeps the header's height while a session loads. */}
        <div className="flex min-h-11 items-center gap-2">
          {user && <AccountMenu />}
          {status === "anonymous" && (
            <>
              <Link to="/login" state={loginState(location)} className="rounded-lg px-3 py-2 font-medium text-primary hover:bg-green-50 sm:px-4">Log in</Link>
              <Link to="/register" state={loginState(location)} className="rounded-lg bg-primary px-4 py-2 font-medium text-white hover:bg-primary-hover">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
