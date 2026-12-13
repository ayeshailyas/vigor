# Vigor Database

MySQL schema, test data, queries, views, procedures for Vigor.

![Entity Relationship Diagram normalized to 3NF](3nf-erd.png)

## Requirements

- MySQL Server 8.4 LTS (8.0.16+ works for CHECK enforcement), InnoDB, utf8mb4, UTC.
- MySQL client such as or  MySQL Workbench or`the mysql.connector`Python client, which the backend uses.

## Script Files

| File                                                                                            | Purpose                                                         |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `schema.sql`                                                                                  | Creates database `vigor`, 13 tables and `schema_migrations` |
| `indexes.sql`                                                                                 | Secondary indexes matched to `queries.sql`                    |
| `views.sql`                                                                                   | 4 views                                                         |
| `functions.sql`                                                                               | 2 functions, 2 procedures                                       |
| `seed.sql`                                                                                    | Fictional development data (development only)                   |
| `queries.sql`                                                                                 | Reference SQL for the API                                       |
| `normalization.md`, `api_database_mapping.md`, `hosting_setup.md`, `backup_recovery.md` | Design and operations notes                                     |
| `.env.example`                                                                                | Placeholder settings for the backend                            |

Note: In schema.sql you'll see schema_migration, you don't gotta worry about that. It's just a safety thing.

## Local setup

1. Install MySQL Server 8.4 and Workbench; confirm you can connect.
2. Run in order, in one connection: `schema.sql`, `indexes.sql`, `views.sql`, `functions.sql`, then `seed.sql`.
   Workbench: File > Open SQL Script, then Execute (lightning icon). Command line: `mysql -u root -p < schema.sql` and so on.
3. Check: `USE vigor; SHOW TABLES;` shows 14 tables;
   Already have an older `vigor` database? Run `migrations/005_create_plan_requests.sql` to add `PlanRequests` without reloading.
4. Reload from scratch: run `dev_reset.sql`, then step 2 again.
5. Seed logins use the password `VigorDev123!`: `maya.chen@example.com` (Member), `priya.shah@rivermark.example` (Staff, Rivermark), `avery.quinn@vigor.example` (Admin).

Seed data is not repeatable; on a populated database it fails on primary keys. Never load it into production. use it in local only

## Relationships and delete rules

- Municipality has many Users (staff), OutdoorGyms and MunicipalSubscriptions: `ON DELETE RESTRICT`. Deactivate instead of deleting.
- OutdoorGyms has many Reviews, MaintenanceRequests, Checkins: `RESTRICT`. OutdoorGyms to EquipmentInventory: `CASCADE` (inventory is current state only).
- EquipmentTypes to EquipmentInventory: `RESTRICT`; to MaintenanceRequests: `SET NULL`.
- Users to Reviews, MaintenanceRequests, MaintenanceUpdates, Checkins: `RESTRICT`. Deactivate with `is_active`.
- MunicipalSubscriptions to Payments: `RESTRICT`.
- SubscriptionPlans and MunicipalEntities to PlanRequests: `RESTRICT`.
- `ON UPDATE CASCADE` everywhere except `Users.entity_id` and `MunicipalSubscriptions.entity_id`, which use `RESTRICT` (MySQL does not allow CASCADE on a column used in a CHECK or generated column).

## Business rules enforced in the database

One review per user per gym. Staff must have a municipality; Members and Admins must not. A request has `resolved_at` only while Resolved. A successful payment needs a date. One Active subscription per municipality. Ratings 1 to 5; non-negative quantities, prices and amounts; valid coordinates.

## Design decisions

- `MaintenanceUpdates` keeps an audit trail of status changes, written in the same transaction as the status change.
- `MunicipalSubscriptions.monthly_price` freezes the agreed price.
- Accounts use `is_active` so reviews and requests keep their author.
- `EquipmentInventory` uses a composite key because a gym can hold each type only once.
- `Payments` stores provider references only, never card data.
- Gym name search uses `LIKE '%term%'`, which cannot use an index. Fine for a small dataset; switch to FULLTEXT or prefix search if it grows.

## Backend and hosting

Copy `.env.example` to `.env`. Use one pooled `mysql2` connection set, parameterized queries only, and transactions for the maintenance and payment flows.

## Security

No credentials in Git. The frontend never connects to MySQL. Never return `password_hash`. Scope every staff and member query by the session's `entity_id` or `user_id`. Use least-privilege accounts and TLS.

## Troubleshooting

| Symptom                               | Likely cause                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| `Error 3823` on `schema.sql`      | An older copy with CHECK on a CASCADE column; use this version                             |
| `Error 1044` on `CREATE DATABASE` | Host user lacks the privilege; remove that line and select your database                   |
| `Error 1418` creating functions     | Binary logging on a managed host; ask for `log_bin_trust_function_creators` or `SUPER` |
| `Error 1061` duplicate index        | `indexes.sql` was run twice                                                              |
| `Error 1062` on seed                | Seed already loaded; run `dev_reset.sql` first                                           |
| Procedures fail to create             | Run with Workbench or the `mysql` client so `DELIMITER` works                          |
