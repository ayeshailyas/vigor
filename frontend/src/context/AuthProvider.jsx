import { useCallback, useEffect, useState } from "react";
import { isSessionOver, refreshSession, setSessionEndHandler } from "../services/api";
import { authService } from "../services/auth";
import { endSession, hasSession, SESSION_KEY, setToken, startSession } from "../services/session";
import { AuthContext } from "./auth";

const EXPIRED_NOTICE = "Your session has expired. Please log in again.";
const UNAVAILABLE_NOTICE = "We couldn't restore your session. Refresh the page to try again, or log in.";
const LOGOUT_NOTICE = "You're logged out on this page, but we couldn't reach Vigor to finish. We'll try again the next time you open Vigor in this browser.";

function signedOut(extra) {
  return { status: "anonymous", account: null, notice: "", loggedOutTo: "", ...extra };
}

function signedIn(account, temporaryPassword = "") {
  return { status: "authenticated", account, notice: "", loggedOutTo: "", temporaryPassword };
}

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(() => (
    hasSession() ? { ...signedOut(), status: "loading" } : signedOut()
  ));
  const { status, account: user, notice, loggedOutTo, temporaryPassword } = session;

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
    // Kept in memory so the person doesn't retype it when they replace it.
    setSession(signedIn(user, user.must_change_password ? credentials.password : ""));
  }

  async function changePassword(passwords) {
    await authService.changePassword(passwords);
    // The old access token still says a new password is needed. Without it, the
    // next request gets a fresh one.
    setToken(null);
    setSession(signedIn({ ...user, must_change_password: 0 }));
  }

  async function updateProfile(details) {
    setSession(signedIn(await authService.updateProfile(details)));
  }

  // Sign out here right away, then have the backend end the session. `to` is
  // where they go if the page they're on needs an account.
  function logout({ to = "/login" } = {}) {
    endSession();
    setSession(signedOut({ loggedOutTo: to }));
    authService.logout().catch(() => {
      if (!hasSession()) setSession((current) => ({ ...current, notice: LOGOUT_NOTICE }));
    });
  }

  function dismissNotice() {
    setSession((current) => ({ ...current, notice: "" }));
  }

  return (
    <AuthContext.Provider
      value={{ user, status, notice, loggedOutTo, temporaryPassword, register, login, changePassword, updateProfile, logout, dismissNotice }}
    >
      {children}
    </AuthContext.Provider>
  );
}
