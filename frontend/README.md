
# Vigor Frontend

The web app is in [`frontend/`](frontend/) (React, Vite, Tailwind CSS, Leaflet). You need [Node.js](https://nodejs.org/) 20.19 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Stop the server with `Ctrl + C`. Other commands: `npm run build`, `npm run preview`, and `npm run lint`.

### Connecting to the API

The app calls the backend API, which the dev server forwards to `http://127.0.0.1:8000` by default. To use a different address, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`. In production, the address is in `vercel.json`. Without the API, login, registration, Explore Gyms, For Cities, and the admin and employee dashboards don't work. The other pages fall back to sample data.

## Trying it out

These accounts come from `database/scripts/seed.sql` and all use the password `VigorDev123!`. While running `npm run dev`, the login page has a button for each.

| Email                             | Role                    | Opens    |
| --------------------------------- | ----------------------- | -------- |
| `avery.quinn@vigor.example`       | Admin                   | `/admin` |
| `priya.shah@rivermark.example`    | City manager (Rivermark) | `/staff` |
| `luis.ortega@cedarhollow.example` | Employee (Cedar Hollow, whose subscription has expired) | `/staff/subscription` |
| `maya.chen@example.com`           | Member                  | The page they came from, or `/gyms` |

You can also create a member account at `/register`. See [docs/authentication.md](docs/authentication.md) for how auth works.

**Live vs. sample data:** login and registration, Explore Gyms, the For Cities page, gym details, equipment, reviews, equipment reports from members, check-ins, the account pages, and both dashboards use the API. The landing page's gyms and ratings, and the "Reported issue" notes on gym pages, use sample data in `frontend/src/data/`.

See [docs/account-pages.md](docs/account-pages.md) for the member account pages and QR check-in.

## Notes

- Contact details in `frontend/src/data/siteInfo.js` are placeholders, including a deliberately invalid phone number.
- The landing page photo is from [Pexels](https://www.pexels.com/photo/a-squat-rack-at-an-outdoor-gym-6150623/) (free to use).
