import { Navigate, useLocation } from "react-router-dom";
import { dashboardPath, useAuth } from "../context/auth";

export default function RequireRole({ role, children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user) return <Navigate to="/login" state={{ from: pathname }} replace />;
  if (user.role !== role) return <Navigate to={dashboardPath(user) ?? "/"} replace />;
  return children;
}
