import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth";
import { landingPage, loginState } from "../utils/authRedirect";
import LoadingSpinner from "./LoadingSpinner";

// Shows the nested routes only to one role, or to anyone signed in if no role is
// given. This controls what the app displays;
// the backend checks the role again on every protected request.
export default function RequireRole({ role }) {
  const { user, status, loggedOutTo } = useAuth();
  const location = useLocation();

  if (status === "loading") return <LoadingSpinner />;
  // Logging in brings them back here, unless they chose to log out.
  if (!user && loggedOutTo) return <Navigate to={loggedOutTo} replace />;
  if (!user) return <Navigate to="/login" state={loginState(location)} replace />;
  if (role && user.role !== role) return <Navigate to={landingPage(user)} replace />;
  return <Outlet />;
}
