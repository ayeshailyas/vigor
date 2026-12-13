import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth";

// People who logged in with a temporary password have to replace it before they
// can open anything else. The backend refuses their other requests too.
export default function RequireOwnPassword() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (user?.must_change_password && pathname !== "/account") return <Navigate to="/account" replace />;
  return <Outlet />;
}
