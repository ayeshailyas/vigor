# Vigor

**Free outdoor fitness, close to home.**

Vigor helps people find free public outdoor gyms near them, see what equipment each one has, read and write reviews, and report broken equipment so the city can fix it.

## Features

- **Landing page** with a gym search and the closest or most popular gyms.
- **Explore gyms**: a map with a pin for every gym, loaded from the live API. Search by name or address, filter by equipment, and sort by distance from you.
- **Location prompt** that asks before using your location. It stays in the browser and is never saved.
- **Gym pages** with equipment, reviews, and a form to report broken equipment.
- **Reviews**: anyone can read them. Members on the Plus or Pro plan can write one review per gym.
- **Subscription plans** (Starter, Plus, Pro) with monthly or yearly billing (15% off yearly) and a demo checkout.
- **Admin dashboard** with stats, maintenance reports, a gym overview, and recent activity.

## Running the app

1. Set up a local MySQL database. Run`schema.sql`, `indexes.sql`, `views.sql`, `functions.sql`, and `seed.sql`in order from `databases/scripts`. Create a database user for the app server and take note of the connection details (host, port, username, password). See `database/README.md` for details.
2. Run the backend server. See `backend/README.md` for details.
3. Run the frontend server. See `frontend/README.md` for details.
4. Access the app locally at `http://localhost:5173/`
