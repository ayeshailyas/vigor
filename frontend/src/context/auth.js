import { createContext, useContext } from "react";

export const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

const dashboards = { Admin: "/admin", Staff: "/staff" };

// Where an account manages things; undefined for members.
export function dashboardPath(user) {
  return dashboards[user?.role];
}

export function settingsPath(user) {
  return `${dashboardPath(user) ?? "/account"}/settings`;
}
