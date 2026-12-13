# Authentication

How registration, login, logout, and role-based pages work in the Vigor frontend.

## Overview

- Login gives the browser two tokens: a 15-minute **access token** (a JWT) and a long-lived **refresh token**.
- When the access token expires, the app uses the refresh token to get a new one. The user doesn't notice.
- A session lasts 30 days from the last refresh, so regular visitors stay logged in.
- User details, including the role, come from the backend and are held in memory by `AuthProvider`.
- Pages read the signed-in user with the `useAuth()` hook.

```
Login / Register page
        │  login() / register()
        ▼
   AuthProvider ──► services/auth.js ──► services/api.js ──► backend
        │                                     │
        │ user, status                        └─ adds the token, renews it after a 401
        ▼
Navbar, RequireRole, GuestOnly, Pricing, GymReviews, ...
```

## The two tokens

| | Access token (JWT) | Refresh token |
|---|---|---|
| Used for | Calling protected endpoints | Getting a new access token |
| Lasts | 15 minutes | 30 days, renewed with use |
| Kept in | JavaScript memory | `HttpOnly` cookie, `vigor_refresh` |
| Sent by | `services/api.js`, in the `Authorization` header | The browser, only to `/api/auth/*` |
| Checked by | Its signature | Its hash in the `UserSessions` table |
| Can be revoked | No, it expires | Yes |

`localStorage` holds no credentials, only two markers:

- `vigor.session`: a session probably exists, so restore it on page load. Signed-out visitors skip that request. Other tabs watch this value.
- `vigor.pendingLogout`: a logout hasn't reached the backend yet.

## Files

All paths are inside `frontend/src/`.

| File | Responsibility |
|---|---|
| `pages/auth/Login.jsx` | Login form and its error messages |
| `pages/auth/Register.jsx` | Registration form and its error messages |
| `pages/auth/StaffPreview.jsx` | Staff landing page (sample data) |
| `components/PasswordChecklist.jsx` | Password rules that tick off as the user types |
| `components/LogoutButton.jsx` | Logs out and goes to the home page |
| `components/SessionNotice.jsx` | Banner explaining why the user was signed out |
| `components/RequireRole.jsx` | Limits routes to one role |
| `components/GuestOnly.jsx` | Wraps `/login` and `/register`, and redirects signed-in users |
| `context/AuthProvider.jsx` | Holds the session and the auth actions |
| `context/auth.js` | `AuthContext` and the `useAuth()` hook |
| `services/auth.js` | Calls to the auth endpoints |
| `services/api.js` | Shared API client: sends the access token, renews it after a 401, and turns failures into `ApiError` |
| `services/session.js` | Holds the access token in memory and the session marker |
| `utils/validation.js` | Email and password rules |
| `utils/authRedirect.js` | Where to go after login |

The backend side is in `backend/auth.py` (access tokens), `backend/sessions.py` (sessions and the cookie), and `backend/main.py` (endpoints).

## Backend endpoints

| Endpoint | Needs | Used for | Success | Main errors |
|---|---|---|---|---|
| `POST /api/auth/register` | – | Create a member account | `201 { token, user }` and cookie | `400` invalid input, `409` email already registered |
| `POST /api/auth/login` | – | Log in | `200 { token, user }` and cookie | `401` wrong email or password, `403` deactivated account |
| `POST /api/auth/refresh` | Cookie | Get a new access token | `200 { token, user }` and new cookie | `401` session ended, `403` deactivated account |
| `POST /api/auth/logout` | Cookie | End the session | `204`, cookie removed | – |

Registration always creates a `Member`. The request can't choose a role.

## AuthProvider

`AuthProvider` wraps the whole app in `App.jsx`. `useAuth()` returns:

| Value | Meaning |
|---|---|
| `user` | The signed-in user, or `null` |
| `status` | `loading` (restoring a session), `authenticated`, or `anonymous` |
| `register(details)` | Creates the account and signs in. Throws `ApiError` on failure |
| `login({ email, password })` | Signs in. Throws `ApiError` on failure |
| `logout()` | Clears the session |
| `notice`, `dismissNotice()` | Message shown by `SessionNotice` |
| `loggedOut` | `true` after the user logs out, so guarded pages go to `/` instead of `/login` |
| `changePlan(planId)` | Demo only. Saves a member's plan in this browser |

Using it in a component:

```jsx
const { user, status } = useAuth();

if (status === "loading") return <LoadingSpinner />;
if (!user) return <p>Log in to continue.</p>;
return <p>Hi, {user.first_name}</p>;
```

## Flows

**Register:** the page validates the form and calls `register()`. The provider calls the API, keeps the access token, and sets `user`. `GuestOnly` then redirects. The user doesn't need to log in separately.

**Login:** the same flow, using `login()`.

**Page load:** the access token is lost on reload. If `vigor.session` is set, `status` starts as `loading` while the provider calls `/api/auth/refresh`.

- If it succeeds, the user is signed in.
- If the session has ended (401 or 403), the user is signed out.
- If the backend can't be reached or returns a 5xx error, the user appears signed out but the marker and cookie are kept, so refreshing the page can restore the session.

**Logout:** the app signs out immediately and goes to `/`, then asks the backend to end the session and remove the cookie. JavaScript can't remove an `HttpOnly` cookie itself. If the request fails, the user sees a message and the app retries on the next page load.

**Other tabs:** logging in or out in one tab updates the others through the browser's `storage` event on `vigor.session`.

## Validation

The frontend checks these when the form is submitted. The backend enforces the same rules in `validate_email` and `validate_password` in `backend/main.py`. **Change both places together.**

The backend also applies the email and password rules when an admin creates a staff account, the email rules when a user updates their profile, and the password rules when a user changes their password.

| Field | Rule |
|---|---|
| First and last name | Required, up to 100 characters |
| Email | Required, like `name@example.com`, up to 255 characters |
| Password | At least 5 characters, with a letter (A–Z), a number, and one of these special characters: `! @ # $ % ^ & * ? . _ - +`. Other characters are allowed but don't count as the special character |
| Password maximum | 72 bytes, the limit of the backend's bcrypt hashing |

Login checks only that the email is valid and a password was entered. It doesn't apply the password rules, so accounts with older passwords can still log in.

These checks confirm that an email looks valid, not that the address exists.

## Route access

| Route | Who can view it | Everyone else |
|---|---|---|
| `/`, `/gyms`, `/gyms/:id`, `/pricing` | Everyone, no login needed | – |
| `/login`, `/register` | Signed-out visitors | Redirected as described below |
| `/preview/staff` | Staff | Signed out: `/login`. Other roles: their own page |
| `/admin` | Admin | Signed out: `/login`. Other roles: their own page |

After signing in:

| Role | Goes to |
|---|---|
| Member | The page they were on before, or `/gyms` if there isn't one |
| Staff | `/preview/staff` |
| Admin | `/admin` |

Links to `/login` pass `state={loginState(location)}` so members can return to their page. Use the same helper for any new login link.

To protect a new page, nest its route:

```jsx
<Route element={<RequireRole role="Admin" />}>
  <Route path="/admin/reports" element={<Reports />} />
</Route>
```

`RequireRole` only controls what the app shows. The backend must check the role on every endpoint that returns or changes protected data, using `require_roles(...)`.

## Renewing a session

When a request gets a 401, `services/api.js` calls `/api/auth/refresh` once and retries the request. Requests that fail at the same time share one refresh. If the refresh itself returns 401 or 403, the session is over: the user is signed out and sees "Your session has expired. Please log in again." Public pages stay open, and protected pages redirect to `/login`.

A 401 that remains after a successful refresh is passed to the caller as a normal error and doesn't sign the user out. For example, the change-password endpoint returns 401 for a wrong current password.

On each refresh, the backend:

1. Finds the session by the token's hash, and checks that it hasn't expired or been revoked.
2. Replaces the refresh token and moves the expiry to 30 days from now.
3. Returns a new access token with the user's current role.

**Reused tokens:** if a refresh token is used after it was replaced, it may have been copied, so the backend revokes the session. For 30 seconds after a replacement, the old token still works and returns the same new one. This covers two tabs refreshing together and reloads that lose the response.

A session ends when:

- 30 days pass without a refresh.
- The user is Staff or Admin and 90 days have passed since they last logged in.
- The user logs out, which affects only that browser.
- The password changes. This ends every session except the one making the change.
- The account is deactivated.

The limits are constants at the top of `backend/sessions.py`, and the access token lifetime is in `backend/auth.py`.

## Why API calls use this site's address

The app calls `/api/...` on its own address, and that path is forwarded to the backend:

- **Production:** by the first rewrite in `vercel.json`. Update it if the backend moves.
- **Local development:** by the proxy in `vite.config.js`, to `VITE_API_URL` or `http://127.0.0.1:8000`.

Otherwise the cookie would belong to another site, and browsers such as Safari could block it.

The backend also checks the `Origin` of refresh and logout requests. Every address that serves the app must be in the backend's `CORS_ORIGINS`, including any Vercel preview address you want logins to work on.

## Error messages

| Situation | What the user sees |
|---|---|
| Invalid field | A message under that field, and focus moves to the first one |
| Wrong email or password | "That email and password don't match an account. Check both and try again." |
| Email already registered | "An account with this email already exists. Log in instead, or use a different email." |
| Deactivated account | "This account has been deactivated. Contact Vigor support for help." |
| Server unreachable | "We can't reach Vigor right now. Check your connection and try again." |
| Server error (5xx) | "Something went wrong on our end. Please try again in a few minutes." |

Backend details from 5xx errors are never shown, because they can contain database messages. Login gives the same message for an unknown email and a wrong password, so it doesn't reveal which emails have accounts.

## Known limits

- **Access tokens can't be revoked.** After a logout, deactivation, or role change, an access token that was already issued works for up to 15 minutes.
- **A role change shows in the app after a page reload.** The backend applies it within 15 minutes either way.
- **An idle page doesn't notice that its session ended** until it makes a request that needs login.
- **There is no "log out everywhere" button or list of devices.** The `UserSessions` table supports adding them.
- **Member plans and most page data are still sample data.** Sample reviews use user IDs that overlap with real accounts, so a real user may see "(you)" on a sample review.
