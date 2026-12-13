import { getToken, hasSession, setToken } from "./session";

// Requests go to this site's own /api path, so the refresh cookie counts as
// first-party. vite.config.js and vercel.json forward /api to the backend.

export class ApiError extends Error {
  // status is 0 when the server couldn't be reached.
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let onSessionEnd = () => {};

// AuthProvider registers here to sign the user out when the session ends.
export function setSessionEndHandler(handler) {
  onSessionEnd = handler;
}

// True when the backend refused to renew the session, rather than being unavailable.
export function isSessionOver(error) {
  return error.status === 401 || error.status === 403;
}

async function errorMessage(response) {
  // Server errors can contain database details, so never show them.
  if (response.status >= 500) {
    return "Something went wrong on our end. Please try again in a few minutes.";
  }
  const body = await response.json().catch(() => null);
  return typeof body?.detail === "string"
    ? body.detail
    : "We couldn't complete that request. Please try again.";
}

async function send(endpoint, options, token) {
  try {
    return await fetch(endpoint, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("We can't reach Vigor right now. Check your connection and try again.", 0);
  }
}

async function read(response) {
  if (!response.ok) throw new ApiError(await errorMessage(response), response.status);
  return response.status === 204 ? null : response.json();
}

let refreshing = null;

// Exchange the refresh cookie for a new access token and return the user.
// Requests that need this at the same time share one call.
export function refreshSession() {
  const previous = getToken();
  refreshing ??= send("/api/auth/refresh", { method: "POST" })
    .then(read)
    .then(({ token, user }) => {
      // Don't bring back a session the user ended while this was running.
      if (hasSession() && getToken() === previous) setToken(token);
      return user;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}

// Pass `auth: false` for requests that don't use the session.
async function request(endpoint, { auth = true, ...options } = {}) {
  const token = auth ? getToken() : null;
  let response = await send(endpoint, options, token);

  // The access token is missing or expired: renew it, then try once more.
  if (response.status === 401 && auth && hasSession()) {
    if (getToken() === token) {
      try {
        await refreshSession();
      } catch (error) {
        if (isSessionOver(error)) onSessionEnd();
        throw error;
      }
    }
    response = await send(endpoint, options, getToken());
  }

  return read(response);
}

export const api = {
  get: (endpoint, options = {}) =>
    request(endpoint, { ...options, method: "GET" }),

  post: (endpoint, data, options = {}) =>
    request(endpoint, {
      ...options,
      method: "POST",
      body: JSON.stringify(data),
    }),

  patch: (endpoint, data, options = {}) =>
    request(endpoint, {
      ...options,
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  put: (endpoint, data, options = {}) =>
    request(endpoint, {
      ...options,
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (endpoint, options = {}) =>
    request(endpoint, { ...options, method: "DELETE" }),
};