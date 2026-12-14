# Gym pages

`pages/public/GymDetails.jsx` loads a gym, its equipment, and its maintenance requests. The sections are in `components/gym-page/`, stacked so that a long one never leaves a gap beside a short one.

| Section | Component | Endpoints |
|---|---|---|
| Photo, name, address, coordinates, accessibility, directions | `GymInfo` | `GET /api/gyms/{gym_id}` |
| Equipment | `GymEquipment` | `GET /api/gyms/{gym_id}/inventory` |
| Reviews | `GymReviews` | `GET` and `POST /api/gyms/{gym_id}/reviews`, `PUT` and `DELETE /api/reviews/{review_id}` |
| Maintenance | `GymRequests`, `RequestList`, `RequestCard` | `GET` and `POST /api/gyms/{gym_id}/maintenance-requests`, `POST /api/maintenance-requests/{request_id}/updates`, `DELETE /api/maintenance-requests/{request_id}` |

Everyone can read every section. Only members can write, and only while the gym is open. City staff answer requests in their dashboard.

## Reviews

A member has one review per gym, highlighted in its usual place in the list. The button says "Write a review", or "Edit your review" once they have one. If they already reviewed the gym in another tab, what they just wrote opens as an edit of that review instead of being lost. The list starts with 5 reviews, with a button to show the rest.

## Maintenance requests

`RequestList` and `RequestCard`, in `components/requests/`, are also used on the member's own requests page (`/account/requests`), so both work the same way.

- **Groups:** open requests (Pending and In Progress) are on top. Resolved, Cancelled, and Rejected are drop-downs, shown only when they have requests.
- **History:** each request lists when it was reported, each status change, and each update, with who made it.
- **Updates:** any member can add one to an open request. They're rows in `MaintenanceUpdates` with the same previous and new status, so the status doesn't change. Staff see them in their dashboard.
- **Cancelling:** only whoever reported it can, while it's open. The page learns which requests are theirs from `GET /api/users/me/maintenance-requests`.
- **Names:** a first name and last initial, for members and staff. Updates from staff also name their municipality.

## Photos

`image_url` on the gym. Without one, or if it doesn't load, the page shows a placeholder.
