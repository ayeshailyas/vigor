import { NavLink, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth";
import { getPlan } from "../data/mockPlans";
import { landingPage, loginState } from "../utils/authRedirect";
import LogoutButton from "./LogoutButton";

export default function Navbar() {
  const { user, status } = useAuth();
  const location = useLocation();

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

        <div className="flex items-center gap-6">
          <NavLink to="/" end className={linkStyle}>
            Home
          </NavLink>

          <NavLink to="/gyms" className={linkStyle}>
            Explore Gyms
          </NavLink>

          <NavLink to="/pricing" className={linkStyle}>
            Pricing
          </NavLink>

          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm">
                {user.first_name}
                <Link
                  to={user.role === "Member" ? "/pricing" : landingPage(user.role)}
                  className="ml-2 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-primary hover:bg-green-100"
                >
                  {user.role === "Member" ? getPlan(user.plan_id).name : `${user.role} page`}
                </Link>
              </span>
              <LogoutButton className="border-primary text-primary hover:bg-green-50" />
            </div>
          ) : status !== "loading" && (
            <Link
              to="/login"
              state={loginState(location)}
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