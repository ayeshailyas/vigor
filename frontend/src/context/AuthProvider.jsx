import { useEffect, useState } from "react";
import { mockUsers } from "../data/mockUsers";
import { AuthContext } from "./auth";

// Demo sign-in only: looks accounts up in mock data and keeps the session in
// localStorage. Replace with the backend's auth endpoints when they're wired up.

const SESSION_KEY = "vigor.session";
const PLANS_KEY = "vigor.plans";

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export default function AuthProvider({ children }) {
  const [userId, setUserId] = useState(() => load(SESSION_KEY, null));
  // Plan changes made on the pricing page, keyed by user_id.
  const [planChanges, setPlanChanges] = useState(() => load(PLANS_KEY, {}));

  useEffect(() => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(userId));
    localStorage.setItem(PLANS_KEY, JSON.stringify(planChanges));
  }, [userId, planChanges]);

  const account = mockUsers.find((user) => user.user_id === userId);
  const user = account ? { ...account, plan_id: planChanges[account.user_id] ?? account.plan_id } : null;

  function login(email) {
    const match = mockUsers.find((item) => item.email.toLowerCase() === email.trim().toLowerCase());
    if (match) setUserId(match.user_id);
    return Boolean(match);
  }

  function logout() {
    setUserId(null);
  }

  function changePlan(planId) {
    if (user) setPlanChanges((current) => ({ ...current, [user.user_id]: planId }));
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, changePlan }}>
      {children}
    </AuthContext.Provider>
  );
}
