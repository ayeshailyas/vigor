
# Vigor Frontend

The web app is in [`frontend/`](frontend/) (React, Vite, Tailwind CSS, Leaflet). You need [Node.js](https://nodejs.org/) 20.19 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Stop the server with `Ctrl + C`. Other commands: `npm run build`, `npm run preview`, and `npm run lint`.

### Connecting to the API

Explore Gyms loads its gyms and equipment from the backend API, which the dev server forwards to `http://127.0.0.1:8000` by default. To use a different address, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`. In production, the address is in `vercel.json`. Without the API, Explore Gyms shows "Couldn't load gyms." Login and registration need the API too. The other public pages still work because they use sample data for now.

The FastAPI backend and MySQL database live on the `backend` branch and aren't merged into `main` yet.

## Trying it out

Login and registration use the backend API, so both the API and the database need to be running. Create a member account at `/register`, or use the accounts from the database seed script. Their password is in [`database/README.md`](../database/README.md).

| Email                           | Role   | Page after login                     |
| ------------------------------- | ------ | ------------------------------------ |
| `maya.chen@example.com`         | Member | The page they came from, or `/gyms`  |
| `priya.shah@rivermark.example`  | Staff  | `/preview/staff`                     |
| `avery.quinn@vigor.example`     | Admin  | `/admin`                             |

See [docs/authentication.md](docs/authentication.md) for how auth works.

Member plans are still a demo. Every account starts on Starter, and plan changes are saved only in your browser. Writing reviews needs Plus or Pro.

The checkout is a demo and doesn't charge anything. Use test card `4242 4242 4242 4242`, any future expiry date, any 3-digit CVC, and any 5-digit ZIP.

**Live vs. sample data:** Explore Gyms, login, and registration use the live API. Everything else (landing page gyms, gym details, reviews, equipment reports, plans, staff page, admin dashboard) uses sample data in `frontend/src/data/`. New reviews and reports disappear on refresh.

## Notes

- Contact details in `frontend/src/data/siteInfo.js` are placeholders, including a deliberately invalid phone number.
- The landing page photo is from [Pexels](https://www.pexels.com/photo/a-squat-rack-at-an-outdoor-gym-6150623/) (free to use).
