import { api } from "./api";

// Set while a logout still has to reach the backend. Only the backend can end
// the session and remove its cookie.
const PENDING_LOGOUT_KEY = "vigor.pendingLogout";

let logoutRequest = null;

// Login and register wait for a running logout. Otherwise its response could
// remove the new session's cookie.
async function signIn(endpoint, data) {
  await logoutRequest?.catch(() => {});
  const result = await api.post(endpoint, data, { auth: false });
  localStorage.removeItem(PENDING_LOGOUT_KEY);
  return result;
}

export const authService = {
  register: (details) => signIn("/api/auth/register", details),
  login: (credentials) => signIn("/api/auth/login", credentials),

  logout() {
    localStorage.setItem(PENDING_LOGOUT_KEY, "1");
    // keepalive lets the request finish if the tab is closed.
    logoutRequest ??= api
      .post("/api/auth/logout", undefined, { auth: false, keepalive: true })
      .then(() => localStorage.removeItem(PENDING_LOGOUT_KEY))
      .finally(() => { logoutRequest = null; });
    return logoutRequest;
  },

  changePassword: (passwords) => api.put("/api/users/me/password", passwords),

  updateProfile: (details) => api.put("/api/users/me", details),

  hasPendingLogout: () => localStorage.getItem(PENDING_LOGOUT_KEY) !== null,
};
