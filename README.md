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

The web app is in [`frontend/`](frontend/) (React, Vite, Tailwind CSS, Leaflet). You need [Node.js](https://nodejs.org/) 20.19 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Stop the server with `Ctrl + C`. Other commands: `npm run build`, `npm run preview`, and `npm run lint`.

### Connecting to the API

Explore Gyms loads its gyms and equipment from the backend API, at `http://localhost:8000` by default. To use a different address, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`. Without the API, Explore Gyms shows "Couldn't load gyms." The other pages still work because they use sample data for now.

The FastAPI backend and MySQL database live on the `backend` branch and aren't merged into `main` yet.

## Trying it out

Login is a demo: it accepts any password for these sample accounts.

| Email | Plan | Can write reviews? |
|---|---|---|
| `member1@example.com` | Plus | Yes |
| `member2@example.com` | Starter | No, until upgraded on the Pricing page |

The checkout is a demo too and doesn't charge anything. Use test card `4242 4242 4242 4242`, any future expiry date, any 3-digit CVC, and any 5-digit ZIP.

**Live vs. sample data:** Explore Gyms uses the live API. Everything else (landing page gyms, gym details, reviews, equipment reports, login, plans, admin dashboard) uses sample data in `frontend/src/data/`. New reviews and reports disappear on refresh.

## Notes

- Contact details in `frontend/src/data/siteInfo.js` are placeholders, including a deliberately invalid phone number.
- The landing page photo is from [Pexels](https://www.pexels.com/photo/a-squat-rack-at-an-outdoor-gym-6150623/) (free to use).
