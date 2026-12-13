import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/auth";
import { landingPage } from "../utils/authRedirect";
import LoadingSpinner from "./LoadingSpinner";

// Shows the nested routes only to one role. This controls what the app displays;
// the backend checks the role again on every protected request.
export default function RequireRole({ role }) {
  const { user, status, loggedOut } = useAuth();

  if (status === "loading") return <LoadingSpinner />;
  if (!user) return <Navigate to={loggedOut ? "/" : "/login"} replace />;
  if (user.role !== role) return <Navigate to={landingPage(user.role)} replace />;
  return <Outlet />;
}
