import { useCallback, useEffect, useState } from "react";
import { isSessionOver, refreshSession, setSessionEndHandler } from "../services/api";
import { authService } from "../services/auth";
import { endSession, hasSession, SESSION_KEY, setToken, startSession } from "../services/session";
import { AuthContext } from "./auth";

// Member plans have no backend yet, so plan changes stay in this browser.
const PLANS_KEY = "vigor.memberPlans";
const DEFAULT_PLAN_ID = 1;

const EXPIRED_NOTICE = "Your session has expired. Please log in again.";
const UNAVAILABLE_NOTICE = "We couldn't restore your session. Refresh the page to try again, or log in.";
const LOGOUT_NOTICE = "You're logged out on this page, but we couldn't reach Vigor to finish. We'll try again the next time you open Vigor in this browser.";

function loadPlans() {
  try {
    return JSON.parse(localStorage.getItem(PLANS_KEY)) ?? {};
  } catch {
    return {};
  }
}

function signedOut(extra) {
  return { status: "anonymous", account: null, notice: "", loggedOut: false, ...extra };
}

function signedIn(account) {
  return { status: "authenticated", account, notice: "", loggedOut: false };
}

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(() => (
    hasSession() ? { ...signedOut(), status: "loading" } : signedOut()
  ));
  const [planChanges, setPlanChanges] = useState(loadPlans);
  const { status, account, notice, loggedOut } = session;

  useEffect(() => {
    localStorage.setItem(PLANS_KEY, JSON.stringify(planChanges));
  }, [planChanges]);

  const expireSession = useCallback(() => {
    endSession();
    setSession(signedOut({ notice: EXPIRED_NOTICE }));
  }, []);

  // Use the refresh cookie to turn an earlier login back into a signed-in user.
  const restoreSession = useCallback(() => (
    refreshSession().then(
      (user) => {
        if (hasSession()) setSession(signedIn(user));
      },
      (error) => {
        if (!hasSession()) return;
        if (isSessionOver(error)) expireSession();
        // The session may still be good, so a refresh of the page can try again.
        else setSession(signedOut({ notice: UNAVAILABLE_NOTICE }));
      },
    )
  ), [expireSession]);

  useEffect(() => {
    setSessionEndHandler(expireSession);
    if (hasSession()) restoreSession();
    // Finish a logout that couldn't reach the backend last time.
    else if (authService.hasPendingLogout()) authService.logout().catch(() => {});
    return () => setSessionEndHandler(() => {});
  }, [expireSession, restoreSession]);

  // Follow logins and logouts made in other tabs.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== SESSION_KEY && event.key !== null) return;
      setToken(null); // It may belong to a different user now.
      if (hasSession()) restoreSession();
      else setSession(signedOut());
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [restoreSession]);

  async function register(details) {
    const { token, user } = await authService.register(details);
    startSession(token);
    setSession(signedIn(user));
  }

  async function login(credentials) {
    const { token, user } = await authService.login(credentials);
    startSession(token);
    setSession(signedIn(user));
  }

  // Sign out here right away, then have the backend end the session.
  function logout() {
    endSession();
    setSession(signedOut({ loggedOut: true }));
    authService.logout().catch(() => {
      if (!hasSession()) setSession((current) => ({ ...current, notice: LOGOUT_NOTICE }));
    });
  }

  function dismissNotice() {
    setSession((current) => ({ ...current, notice: "" }));
  }

  function changePlan(planId) {
    if (account) setPlanChanges((current) => ({ ...current, [account.user_id]: planId }));
  }

  const user = account
    ? { ...account, plan_id: planChanges[account.user_id] ?? DEFAULT_PLAN_ID }
    : null;

  return (
    <AuthContext.Provider
      value={{ user, status, notice, loggedOut, register, login, logout, dismissNotice, changePlan }}
    >
      {children}
    </AuthContext.Provider>
  );
}
