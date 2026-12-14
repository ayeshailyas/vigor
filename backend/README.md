# Vigor Backend API

REST API for the **Vigor** outdoor gym management platform, built with **FastAPI**, **MySQL**, and **JWT** role-based authentication (`Member`, `Staff`, `Admin`).

---

## Prerequisites

- **Python 3.10+**
- A running **MySQL 8** instance with the `vigor` database initialized

---

## Local Setup

1. **Create and activate a virtual environment** (from `backend/`):

   ```bash
   python -m venv venv
   # Windows (PowerShell)
   .\venv\Scripts\Activate.ps1
   # macOS / Linux
   source venv/bin/activate
   ```

2. **Install dependencies:**

   ```bash
   pip install -r requirements.txt
   ```

3. **Configure environment variables:**
   Create a `.env` file in `backend/` (untracked by Git):

   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=your_mysql_user
   DB_PASSWORD=your_mysql_password
   DB_NAME=vigor
   JWT_SECRET=your_secret_key_here
   # Optional: comma-separated list of allowed origins
   CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173
   ```

4. **Start the development server:**

   ```bash
   uvicorn main:app --reload
   ```

5. **Create the first admin** (new databases without the seed data, such as production):

   ```bash
   python create_admin.py
   ```

   It stops if an admin already exists. After that, admins add others from the dashboard.

6. **Verify:**
   - Health check: `GET http://127.0.0.1:8000/api/health`
   - Interactive OpenAPI / Swagger docs: `http://127.0.0.1:8000/docs`

---

## Running with Docker

The image installs the dependencies and copies only the Python files, so `.env` is never in it. From `backend/`:

```bash
docker build -t vigor-api .
docker run --rm -p 8000:10000 --env-file .env -e DB_HOST=host.docker.internal vigor-api
```

`host.docker.internal` is your own computer, for a MySQL that runs there. Leave that setting out for a hosted database.

---

## Deploying on Render

1. Run any new files in `database/migrations/` on the production database first. See [database/README.md](../database/README.md).
2. Create a **Web Service** from this repository, with **Language** set to Docker and **Root Directory** set to `backend`. To switch an existing service, use **Settings > Build > Source > Edit** and choose the Docker runtime, then clear any **Docker Command**, so the one in the `Dockerfile` is used. Its address and environment variables stay the same.
3. Set **Health Check Path** to `/api/health`.
4. Set the environment variables:

   | Variable | Value |
   |---|---|
   | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | The production database |
   | `DB_SSL` | `true` |
   | `DB_SSL_CA` | Only if the database has its own certificate: add it as a secret file and use `/etc/secrets/<filename>` |
   | `DB_CONNECTION_LIMIT` | Optional, 10 by default. Lower it if the database allows fewer connections |
   | `JWT_SECRET` | A long random value, such as from `openssl rand -hex 32`. Changing it logs everyone out |
   | `CORS_ORIGINS` | The frontend's address, with `https://` and no slash at the end |

   Render sets `PORT` itself.
5. If the service's address is new, update the first rewrite in `frontend/vercel.json`.

---

## Authentication & Authorization

- **Access token:** a JWT that lasts 15 minutes. `POST /api/auth/register`, `/login`, and `/refresh` return it as `{"token": "<jwt>", "user": { ... }}`.
- **Refresh token:** an `HttpOnly` cookie named `vigor_refresh`, set by the same endpoints. `POST /api/auth/refresh` exchanges it for a new access token and replaces the cookie.
- **Sessions:** each login is a row in `UserSessions` and ends after 30 days without a refresh. `Staff` and `Admin` must also log in again 90 days after their last login. The limits are constants in `sessions.py`.
- **Allowed origins:** refresh and logout reject browser requests from origins that aren't in `CORS_ORIGINS`.
- **Protected routes:** Require `Authorization: Bearer <token>`.
- **Roles:**
  - `Member` — public users; scoped to their own profile, reviews, maintenance requests, and check-ins.
  - `Staff` — municipal staff; scoped to their assigned `entity_id`. Staff with `is_manager` set are managers, who also manage the staff accounts in their own municipality.
  - New admin, manager, and staff accounts get a temporary password that lasts 7 days. Until it's replaced, the account can only change its password or log out.
  - `Admin` — platform-wide access.
- **Account deactivation:** `DELETE /api/users/me` (`Member`) and `DELETE /api/users/{user_id}` (`Admin`) soft-deactivate accounts (`is_active = FALSE`). Deactivated users can't log in and their sessions are revoked. A JWT they already hold works until it expires, up to 15 minutes later. Changing a password logs out all other devices the same way.

---

## Error Responses

Database and validation errors are mapped to standard HTTP status codes:

- `400 Bad Request` — missing/invalid input or database `CHECK`/range constraint failure
- `401 Unauthorized` — invalid credentials or missing/invalid/expired JWT
- `403 Forbidden` — insufficient role, deactivated account, or cross-municipality access
- `404 Not Found` — resource not found or outside the caller's scope
- `409 Conflict` — unique constraint violation (duplicate email, review, gym equipment, active subscription, or transaction reference) or invalid state transition

---

## API Surface (66 Endpoints + Health)

Full schemas and live request testing are available at `/docs`.

1. **Auth & Users** — register, login, refresh, logout, profile (`GET`/`PUT /api/users/me`), password change, member self-deactivation, and account management: admins and managers create accounts, reset passwords, and deactivate accounts within their reach.
2. **Municipal Entities** — public listing/detail and admin CRUD/deactivation.
3. **Outdoor Gyms** — public search & filtering (name, address, entity, equipment, minimum rating, lat/lng radius), gym detail with ratings & maintenance summaries, and staff/admin CRUD.
4. **Equipment & Inventory** — public catalog & gym inventory, admin equipment type management, and staff-scoped inventory CRUD.
5. **Reviews** — public gym reviews, member review history, and member CRUD (one review per user per gym).
6. **Maintenance** — a public list for each gym with its update history, member issue submission & soft cancellation, updates from any member, staff/admin listing, and transactional status updates with `MaintenanceUpdates` audit history.
7. **Subscriptions & Plans** — public plan catalog, admin plan CRUD, municipal subscription history, and admin subscription lifecycle management (enforcing one active subscription per municipality). Also plan requests: cities ask for a plan publicly, and an admin approves (creating the municipality and a pending subscription) or declines.
8. **Payments** — scoped subscription/entity payment history, admin ledger & revenue summary, payment recording, and transactional payment recording (adds a month and creates the next invoice) and undoing.
9. **Check-ins** — member gym check-ins (one per gym per hour, otherwise `409`), member check-in history, and staff/admin gym check-in logs.
