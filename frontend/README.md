
# Vigor Frontend

The web app is in [`frontend/`](frontend/) (React, Vite, Tailwind CSS, Leaflet). You need [Node.js](https://nodejs.org/) 20.19 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Stop the server with `Ctrl + C`. Other commands: `npm run build`, `npm run preview`, and `npm run lint`.

### Connecting to the API

The app calls the backend API at `http://localhost:8000` by default. To use a different address, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`. Without the API, Explore Gyms and the admin and employee dashboards don't work. The other pages fall back to sample data.

## Trying it out

These accounts come from `database/scripts/seed.sql` and all use the password `VigorDev123!`. While running `npm run dev`, the login page has a button for each.

| Email                             | Role                    | Opens    |
| --------------------------------- | ----------------------- | -------- |
| `avery.quinn@vigor.example`       | Admin                   | `/admin` |
| `priya.shah@rivermark.example`    | Employee (Rivermark)    | `/staff` |
| `luis.ortega@cedarhollow.example` | Employee (Cedar Hollow) | `/staff` |
| `maya.chen@example.com`           | Member                  | `/gyms`  |

Two demo members work without the backend and accept any password: `member1@example.com` and `member2@example.com`.

**Live vs. sample data:** Explore Gyms, the For Cities page, gym details and equipment, equipment reports from real member accounts, and both dashboards use the API. Landing page gyms, reviews, and registration use sample data in `frontend/src/data/`, and new reviews disappear on refresh.

## Notes

- Contact details in `frontend/src/data/siteInfo.js` are placeholders, including a deliberately invalid phone number.
- The landing page photo is from [Pexels](https://www.pexels.com/photo/a-squat-rack-at-an-outdoor-gym-6150623/) (free to use).
