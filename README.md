# Vigor

**Free outdoor fitness, close to home.**

Vigor helps people find free public outdoor gyms near them, see what equipment each one has, read and write reviews, and report broken equipment so the city can fix it.

## Features

- **Landing page** with a gym search and the closest or most popular gyms.
- **Explore gyms**: a map with a pin for every gym, loaded from the live API. Search by name or address, filter by equipment, and sort by distance from you.
- **Location prompt** that asks before using your location. It stays in the browser and is never saved.
- **Gym pages** with equipment, reviews, and a form to report broken equipment.
- **Reviews**: anyone can read them. Members can write one review per gym.
- **QR check-in**: members scan a code at the gym with their phone to record a visit. Admins download the codes from the dashboard.
- **Account pages**: members see their check-in history, edit or delete reviews, cancel maintenance requests, and manage their details.
- **For Cities** page: Vigor is free for members. Cities and parks departments see the plans here and send a request, which an admin approves or declines in the dashboard.
- **Admin dashboard**: manage municipal subscriptions, payments, plans, municipalities, their employees, and gym check-in codes, and see every maintenance report.
- **Employee dashboard**: city employees update maintenance reports and equipment for their own gyms, and see their city's subscription.

## Running the app

1. Set up a local MySQL database. Run`schema.sql`, `indexes.sql`, `views.sql`, `functions.sql`, and `seed.sql`in order from `databases/scripts`. Create a database user for the app server and take note of the connection details (host, port, username, password). See `database/README.md` for details.
2. Run the backend server. See `backend/README.md` for details.
3. Run the frontend server. See `frontend/README.md` for details.
4. Access the app locally at `http://localhost:5173/`
