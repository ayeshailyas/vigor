
# Vigor Frontend

The web app is in [`frontend/`](frontend/) (React, Vite, Tailwind CSS, Leaflet). You need [Node.js](https://nodejs.org/) 20.19 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Stop the server with `Ctrl + C`. Other commands: `npm run build`, `npm run preview`, and `npm run lint`.

### Connecting to the API

The app calls the backend API, which the dev server forwards to `http://127.0.0.1:8000` by default. To use a different address, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`. In production, the address is in `vercel.json`. Almost every page needs the API; without it, they show an error instead of data.

## Trying it out

These accounts come from `database/scripts/demo-seed.sql` and all use the password `VigorDev123!`. While running `npm run dev`, the login page has a button for each.

| Email                             | Role                    | Opens    |
| --------------------------------- | ----------------------- | -------- |
| `avery.quinn@vigor.example`       | Admin                   | `/admin` |
| `nina.brooks@nycfitness.example`  | Manager (New York City, the fullest dashboard) | `/staff` |
| `marcus.bell@nycfitness.example`  | Staff (New York City)   | `/staff` |
| `priya.shah@rivermark.example`    | Manager (Rivermark, with a payment due soon) | `/staff` |
| `luis.ortega@cedarhollow.example` | Staff (Cedar Hollow, whose subscription has expired) | `/staff`, which only says the dashboard is locked |
| `maya.chen@example.com`           | Member                  | The gym page they came from, `/account` from Home, or `/gyms` |

[database/README.md](../database/README.md#demo-data) lists more accounts and what each city shows. You can also create a member account at `/register`. See [docs/authentication.md](docs/authentication.md) for how auth works, and [docs/navigation.md](docs/navigation.md) for what each kind of user sees. [docs/staff-dashboard.md](docs/staff-dashboard.md) covers the city dashboards, and [docs/billing.md](docs/billing.md) how cities join and pay.

See [docs/account-pages.md](docs/account-pages.md) for the member account pages and QR check-in.

## Notes

- Contact details in `frontend/src/data/siteInfo.js` are placeholders, including a deliberately invalid phone number.
- The landing page photo is from [Pexels](https://www.pexels.com/photo/a-squat-rack-at-an-outdoor-gym-6150623/) (free to use).
