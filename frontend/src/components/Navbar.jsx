import { NavLink, Link } from "react-router-dom";
import { dashboardPath, useAuth } from "../context/auth";

export default function Navbar() {
  const { user, logout } = useAuth();
  const dashboard = dashboardPath(user);

  const linkStyle = ({ isActive }) =>
    `transition-colors ${
      isActive
        ? "text-primary font-semibold"
        : "text-muted hover:text-primary"
    }`;

  return (
    <nav className="bg-surface border-b border-border">
      <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">

        <Link to="/" className="text-2xl font-bold text-primary">
          Vigor
        </Link>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <NavLink to="/" end className={linkStyle}>
            Home
          </NavLink>

          <NavLink to="/gyms" className={linkStyle}>
            Explore Gyms
          </NavLink>

          <NavLink to="/for-cities" className={linkStyle}>
            For Cities
          </NavLink>

          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm">
                {user.first_name}
                {dashboard && (
                  <Link
                    to={dashboard}
                    className="ml-2 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-primary hover:bg-green-100"
                  >
                    Dashboard
                  </Link>
                )}
              </span>
              <button
                type="button"
                onClick={logout}
                className="border border-primary text-primary hover:bg-green-50 px-4 py-2 rounded-lg text-sm"
              >
                Log out
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="bg-primary hover:bg-primary-hover text-white px-5 py-2 rounded-lg"
            >
              Login
            </Link>
          )}
        </div>

      </div>
    </nav>
  );
}