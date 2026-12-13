// The signed-in session. Demo members are stored as a mock user_id; backend
// accounts are stored as { token, user } from /api/auth/login.

const SESSION_KEY = "vigor.session";

// Fired when the backend rejects our token, so the app can sign the user out.
export const SESSION_EXPIRED = "vigor:session-expired";

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function getToken() {
  return loadSession()?.token ?? null;
}
