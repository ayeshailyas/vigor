# Account pages and QR check-in

## Account pages

`layouts/AccountLayout.jsx` loads the member's data once. Pages read it with `useOutletContext()` and call `reload()` after a change. Activity, Reviews, and Requests are in the main menu, and Settings is in the account menu. See [Layouts and navigation](navigation.md).

| Route | Page | Endpoints |
|---|---|---|
| `/account` | `pages/account/Activity.jsx`: totals, calendar, most visited gyms, history | `GET /api/users/me/checkins` |
| `/account/reviews` | `pages/account/Reviews.jsx`: edit and delete reviews | `GET /api/users/me/reviews`, `PUT` and `DELETE /api/reviews/{review_id}` |
| `/account/requests` | `pages/account/Requests.jsx`: follow, update, and cancel maintenance requests | `GET /api/users/me/maintenance-requests`, `POST /api/maintenance-requests/{request_id}/updates`, `DELETE /api/maintenance-requests/{request_id}` |
| `/account/settings` | `pages/account/Settings.jsx`: details, password, deactivation | `PUT` and `DELETE /api/users/me`, `PUT /api/users/me/password` |

These pages are for members. Staff and admins have the same Settings page inside their dashboard, at `/staff/settings` and `/admin/settings`. Staff also see their municipality's contact details there, which only Vigor admins can change. Only Pending and In Progress requests can be cancelled. Reviews and requests can also be managed on each gym's page; see [Gym pages](gym-pages.md).

`utils/checkins.js` works out the calendar, streak, and totals in the visitor's own time zone. Weeks start on Sunday. A streak counts weeks in a row with at least one check-in, and the current week doesn't break it until it's over.

## QR check-in

1. A Vigor admin opens **Check-in installation** (`/admin/check-in`), chooses **View code** on a gym, downloads the image, and has it posted at the gym. City staff don't manage codes, and admins don't edit gyms.
2. The code holds a link with the gym's ID: `https://<site>/gyms/{gym_id}/check-in`. A phone's own camera opens it, so there's no app or scanner to load.
3. A visitor who isn't logged in logs in or registers, then returns to the same page.
4. They tap **Check in**, which calls `POST /api/gyms/{gym_id}/checkins`.

A second check-in at the same gym within an hour returns `409`, so scanning twice doesn't count as two visits.

- **Print codes from the live site.** The link uses the address the dashboard is open on, so a code made on `localhost` only works on that computer.
- **The code doesn't prove that someone is at the gym.** Anyone with the link can open it from anywhere.
