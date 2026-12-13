// The access token stays in memory, so scripts can't find it in browser storage.
// The refresh token is in an HttpOnly cookie that only the backend can read.
let accessToken = null;

export function getToken() {
  return accessToken;
}

export function setToken(token) {
  accessToken = token;
}

// A marker, not a credential. It tells the app that a session probably exists,
// so signed-out visitors don't wait for a refresh request. Other tabs notice
// when it changes.
export const SESSION_KEY = "vigor.session";

export function hasSession() {
  return localStorage.getItem(SESSION_KEY) !== null;
}

export function startSession(token) {
  accessToken = token;
  localStorage.setItem(SESSION_KEY, String(Date.now()));
}

export function endSession() {
  accessToken = null;
  localStorage.removeItem(SESSION_KEY);
}
