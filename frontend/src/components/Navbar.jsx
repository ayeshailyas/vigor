import { NavLink, Link } from "react-router-dom";

export default function Navbar() {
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

          <Link
            to="/login"
            className="bg-primary hover:bg-primary-hover text-white px-5 py-2 rounded-lg"
          >
            Login
          </Link>
        </div>

      </div>
    </nav>
  );
}