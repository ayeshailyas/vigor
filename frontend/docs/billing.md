# Billing and onboarding

A city pays for a month at a time. Recording a payment adds a month, and the dashboard is open until the paid time runs out. Vigor doesn't take payments or send email, so admins do both themselves and record the result.

## The flow

1. **Join.** A request from For Cities, or **Add a city**, appears on Onboarding. Approving it creates the city, a Pending subscription, its first invoice, and its first manager's login.
2. **Start.** Recording the first payment makes it Active for a month from that day and creates the next invoice.
3. **Renew.** The next invoice is due by the last paid day. Paying early adds the month to the end.
4. **Expire.** After the last paid day the dashboard is locked. Paying opens it again, with a new month from that day.
5. **Cancel.** The next invoice is removed, and the dashboard stays open until the paid time ends. It can be undone until then. Afterwards an admin can start a new subscription.
6. **Change plan.** The gym limit changes today, and the price from the next invoice. The city's open gyms have to fit.

| Status | Meaning | Stored as |
|---|---|---|
| Pending | Waiting for the first payment | `Pending` |
| Active | Paid for today | `Active` |
| Expired | Paid time ran out | `Active`, with `end_date` in the past |
| Cancelled | Won't renew. Open until `end_date` | `Cancelled` |

Nothing runs on a schedule: the backend compares `end_date` with today (UTC) each time, and sends `is_open` with each subscription.

## Who can do what

| | Manager | Admin |
|---|---|---|
| See the plan and payments | Own city | All |
| Change plan, cancel, undo cancelling | Own city | All |
| Approve a city, cancel its setup, start it again | No | Yes |
| Record a payment, or undo the latest one | No | Yes |

## Endpoints

| Action | Endpoint |
|---|---|
| Approve a city | `POST /api/plan-requests/{id}/approve`, with an optional `entity_id` and `manager` |
| Start again | `POST /api/municipal-entities/{id}/subscriptions` |
| Record or undo a payment | `PATCH /api/payments/{id}`, with `payment_status` `Successful` or `Pending` |
| Change plan | `PUT /api/municipal-entities/{id}/subscription` |
| Cancel | `DELETE /api/subscriptions/{id}` |
| Undo cancelling | `POST /api/subscriptions/{id}/resume` |

`PATCH /api/subscriptions/{id}/status` and `POST /api/subscriptions/{id}/payments` are still there for admins, but the dashboards don't use them and they skip these rules.

## Gyms after a subscription ends

They stay listed, with reviews and check-ins. New reports and updates are refused, and `takes_reports` tells the gym page to say so. Members can still cancel their own reports.
