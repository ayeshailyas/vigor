# Staff and manager dashboards

Both are at `/staff`. Managers are staff with `is_manager` set, and see two more pages.

| Page | Who | What it does |
|---|---|---|
| Overview (`/staff`) | Everyone | Request and gym counts, and the requests waiting longest. Each one opens what it names. Managers are also told when a payment is due or the dashboard is about to close |
| Maintenance (`/staff/maintenance`) | Everyone | Requests by status, with a form in each card to change the status or add an update. `?view=insights` has the numbers, and `?gym=` shows one gym |
| Gyms (`/staff/gyms`) | Everyone | The city's gyms. `/staff/gyms/new` adds one, and `/staff/gyms/:id` edits its details and equipment, and closes or reopens it |
| Subscription (`/staff/subscription`) | Managers | The plan, changing or cancelling it, and payments |
| Team (`/staff/team`) | Managers | Staff accounts. See [Authentication](authentication.md) |

The backend also checks for managers on the subscription, payment, and team endpoints.

## Data

`StaffLayout` loads everything once with `loadStaffData` or `loadManagerData`. Pages read it with `useOutletContext()` and call `reload()` after a change.

Staff who aren't managers can't read the subscription, so `GET /api/municipal-entities/{entity_id}/dashboard-access` tells them whether the dashboard is open and how many open gyms the plan allows.

## Maintenance

- **Links to a request** use `#request-{id}`, which scrolls to it and highlights it.
- **Insights** are worked out in `utils/requestInsights.js` from the same requests. Cancelled and Rejected ones only get their own counts, because they'll never be fixed. The progress chart has one box per request, in the month it was reported, showing its status now. The time to fix runs from when a request was reported until it was resolved.
- **Adding a note** to a resolved request doesn't change when it was fixed.

## Gyms

Equipment is edited right in the list and saves by itself: the condition when it's chosen, and the quantity once typing stops. If a change can't be saved, the row goes back to what it was and says why.

Gyms are closed, not deleted, so their reviews and requests are kept. Closed ones don't count toward the plan's limit.

## Subscription

See [Billing](billing.md) for the rules. Managers can change the plan, cancel, and undo cancelling. Only admins record payments.
