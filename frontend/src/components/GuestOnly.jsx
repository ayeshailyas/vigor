import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth";
import { afterLogin } from "../utils/authRedirect";
import LoadingSpinner from "./LoadingSpinner";

// Wraps Home, /login, and /register, which are only for visitors. Signing in
// re-renders this, which is what sends the user to the right page.
export default function GuestOnly() {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <LoadingSpinner />;
  if (user) {
    const destination = afterLogin(user, location);
    return <Navigate to={destination} state={destination.state} replace />;
  }
  return <Outlet />;
}
