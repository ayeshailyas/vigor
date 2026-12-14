# Vigor

**Free outdoor fitness, close to home.**

Vigor helps people find free public outdoor gyms near them, see what equipment each one has, read and write reviews, and report broken equipment so the city can fix it.

## Features

- **Landing page** with a gym search and the closest or most popular gyms.
- **Explore gyms**: a map and a list of every gym, loaded from the live API. Search by name, and filter by equipment (one or more types), rating, and miles from you. The list sorts by distance or rating, in either direction. The map groups nearby pins, draws the chosen distance, and opens full screen.
- **Location prompt** that asks before using your location. It stays in the browser and is never saved, and you can stop sharing it at any time.
- **Gym pages** with an address, coordinates, accessibility details, directions, equipment, reviews, and maintenance requests with their history.
- **Reviews**: anyone can read them. Members can write one review per gym, and edit or delete it there.
- **Maintenance requests**: anyone can follow them. Members report problems, add updates to any open request, and cancel their own.
- **QR check-in**: members scan a code at the gym with their phone to record a visit. Admins download the codes from the dashboard's Check-in installation page.
- **Account pages**: members see their check-in history, edit or delete reviews, cancel maintenance requests, and manage their details.
- **For Cities** page: Vigor is free for members. Cities and parks departments see the plans here and send a request, which an admin approves or declines in the dashboard.
- **Admin dashboard**: see monthly, quarterly, and fiscal-year revenue, take new cities through onboarding, and manage billing, municipalities and their staff, gyms and their check-in codes, other admins, and plans.
- **Staff dashboard** (**Manager dashboard** for managers): city staff answer maintenance requests, see how quickly they're fixed, and manage gyms and equipment. Managers also change the city's plan, see its payments, and manage staff accounts. Cities pay for a month at a time. When the paid time ends the dashboard is locked, except the subscription page for managers, and their gyms stay listed but stop taking reports.

## Running the app

1. Set up a local MySQL database. Run`schema.sql`, `indexes.sql`, `views.sql`, `functions.sql`, and `demo-seed.sql` in order from `databases/scripts`. Create a database user for the app server and take note of the connection details (host, port, username, password). See `database/README.md` for details.
2. Run the backend server. See `backend/README.md` for details.
3. Run the frontend server. See `frontend/README.md` for details.
4. Access the app locally at `http://localhost:5173/`
