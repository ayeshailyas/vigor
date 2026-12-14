# Vigor Database

MySQL schema, test data, queries, views, procedures for Vigor.

![Entity Relationship Diagram normalized to 3NF](3nf-erd.png)

## Requirements

- MySQL Server 8.4 LTS (8.0.16+ works for CHECK enforcement), InnoDB, utf8mb4, UTC.
- MySQL client such as or  MySQL Workbench or`the mysql.connector`Python client, which the backend uses.

## Script Files

| File                                                                                            | Purpose                                                         |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `schema.sql`                                                                                  | Creates database `vigor`, 14 tables and `schema_migrations` |
| `indexes.sql`                                                                                 | Secondary indexes matched to `queries.sql`                    |
| `views.sql`                                                                                   | 4 views                                                         |
| `functions.sql`                                                                               | 2 functions, 2 procedures                                       |
| `demo-seed.sql` | Demo data: 80 gyms and a year of activity (development only). See [Demo data](#demo-data) |
| `seed.sql` | Smaller, older set of fictional data (development only). Load one seed file, not both |
| `scripts/add_nyc_gyms.sql` | Adds 10 of the New York City gyms to a database that has only the older seed data. Safe to run twice |
| `queries.sql`                                                                                 | Reference SQL for the API                                       |
| `normalization.md`, `api_database_mapping.md`, `hosting_setup.md`, `backup_recovery.md` | Design and operations notes                                     |
| `.env.example`                                                                                | Placeholder settings for the backend                            |

Note: In schema.sql you'll see schema_migration, you don't gotta worry about that. It's just a safety thing.

## Local setup

1. Install MySQL Server 8.4 and Workbench; confirm you can connect.
2. Run in order, in one connection: `schema.sql`, `indexes.sql`, `views.sql`, `functions.sql`, then `demo-seed.sql`.
   Workbench: File > Open SQL Script, then Execute (lightning icon). Command line: `mysql -u root -p < schema.sql` and so on.
3. Check: `USE vigor; SHOW TABLES;` shows 15 tables, plus 4 views.
   Already have an older `vigor` database? See [Updating an existing database](#updating-an-existing-database).
4. To start over with fresh seed data, see [Rebuilding your local database](#rebuilding-your-local-database).
5. Log in with one of the [demo accounts](#demo-data).

## Demo data

`demo-seed.sql` fills an empty database with 80 gyms and about a year of activity. Dates count back from the day you load it, so it always looks current. It can't be loaded twice; see [Rebuilding your local database](#rebuilding-your-local-database).

The gyms in New York City, Los Angeles, Chicago, and San Francisco are placed at real parks, but their names, equipment, staff, and activity are invented. Those cities aren't customers.

**Never load it into production.** Every account, including the admins, has the same public password: `VigorDev123!`.

| City | Shows | Log in as |
|---|---|---|
| New York City | 34 gyms, a year of requests, and a plan upgrade | `nina.brooks@nycfitness.example` (manager), `marcus.bell@nycfitness.example` (staff) |
| Los Angeles | 11 gyms and a year of payments | `diego.morales@lafitness.example` (manager) |
| Chicago | Close to its plan's gym limit | `denise.walker@chicagofitness.example` (manager) |
| San Francisco | One gym place left, and an upgrade from Starter | `kenji.tanaka@sffitness.example` (manager) |
| Rivermark | A payment due in 3 days | `priya.shah@rivermark.example` (manager) |
| Cedar Hollow | An expired subscription, and gyms that don't take reports | `helen.frost@cedarhollow.example` (manager), `luis.ortega@cedarhollow.example` (staff, locked out) |
| Brightwater | A cancelled subscription that stays open for 12 more days | `grace.miller@brightwater.example` (manager) |
| Seattle, Portland | Waiting for their first payment | Log in as an admin |
| Northfield | A subscription that ended, ready to start again | Log in as an admin |

| Other accounts | |
|---|---|
| `avery.quinn@vigor.example` | Admin. Denver and Austin are waiting for an answer on the Onboarding page |
| `ayesha.ilyas@gmail.com`, `maya.chen@example.com` | Members. Ayesha has the most activity |
| `theo.grant@nycfitness.example` | Has to replace a temporary password first. It works for 6 days after loading |

## Rebuilding your local database

**This deletes everything in your local `vigor` database**, including accounts you've created, and loads the demo data again. To pick up a new migration and keep your data, see [Updating an existing database](#updating-an-existing-database) instead.

From the project root, on macOS or Linux:

```bash
cd database/scripts
(echo "DROP DATABASE IF EXISTS vigor;"; cat schema.sql indexes.sql views.sql functions.sql demo-seed.sql) | mysql -h localhost -u root -p --default-character-set=utf8mb4
```

Enter your MySQL root password when asked. It worked if no error is printed, and it's safe to run again. Never change `-h localhost` to a hosted database's address.

If you get `command not found: mysql`, use the full path. On macOS that's usually `/usr/local/mysql/bin/mysql`.

In Workbench, connect to your local server, run `DROP DATABASE IF EXISTS vigor;`, then repeat step 2 of [Local setup](#local-setup).

Afterwards, log in to the app again.

## Updating an existing database

Do this after pulling changes that add files to `database/migrations/`. It keeps your data. In production, do it before deploying the backend: login fails without `006_create_user_sessions.sql` and `007_add_account_management.sql`, and plans and adding gyms fail without `008_add_plan_gym_limits.sql`. `009_start_prepaid_billing.sql` gives existing subscriptions a paid-until date and a next invoice. It also lists old failed, refunded, and extra unpaid payments for you to check.

From the project root, with a MySQL account that can create tables:

```bash
cd database/migrations
read -rs MYSQL_PWD && export MYSQL_PWD   # type the password, then press Enter
DB_HOST=localhost DB_USER=root ./apply_migrations.sh
unset MYSQL_PWD
```

For a hosted database, set `DB_HOST`, `DB_PORT` and `DB_USER` to its values and add `DB_SSL=true`.

The script prints `apply` for each new migration and `skip` for the ones your database already has, so it's safe to run again. To see what has been applied, run `SELECT * FROM vigor.schema_migrations;`.

To change the schema, add a new numbered file and make the same change in `scripts/schema.sql`. Don't edit a migration that has already been applied, because the script will skip it.

The backend's own account doesn't need to create tables. It needs `SELECT, INSERT, UPDATE, DELETE, EXECUTE`.

## Relationships and delete rules

- Municipality has many Users (staff), OutdoorGyms and MunicipalSubscriptions: `ON DELETE RESTRICT`. Deactivate instead of deleting.
- OutdoorGyms has many Reviews, MaintenanceRequests, Checkins: `RESTRICT`. OutdoorGyms to EquipmentInventory: `CASCADE` (inventory is current state only).
- EquipmentTypes to EquipmentInventory: `RESTRICT`; to MaintenanceRequests: `SET NULL`.
- Users to Reviews, MaintenanceRequests, MaintenanceUpdates, Checkins: `RESTRICT`. Deactivate with `is_active`. Users to UserSessions: `CASCADE` (login sessions are disposable).
- MunicipalSubscriptions to Payments: `RESTRICT`.
- SubscriptionPlans and MunicipalEntities to PlanRequests: `RESTRICT`.
- `ON UPDATE CASCADE` everywhere except `Users.entity_id` and `MunicipalSubscriptions.entity_id`, which use `RESTRICT` (MySQL does not allow CASCADE on a column used in a CHECK or generated column).

## Business rules enforced in the database

One review per user per gym. Staff must have a municipality; Members and Admins must not. Only Staff can be managers. A request has `resolved_at` only while Resolved. A successful payment needs a date. One Active subscription per municipality. Ratings 1 to 5; non-negative quantities, prices and amounts; valid coordinates.

## Design decisions

- `UserSessions` stores only hashes of refresh tokens, so a leaked database can't be used to log in.
- `MaintenanceUpdates` keeps an audit trail of status changes, written in the same transaction as the status change.
- `MunicipalSubscriptions.monthly_price` freezes the agreed price. `end_date` is the last day the city has paid for. An Active subscription past it is shown as Expired, which isn't stored.
- `Payments` rows are invoices: Pending is unpaid and Successful is paid. The dashboards no longer use Suspended, Failed, or Refunded.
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
| `Error 1062` on seed                | Seed already loaded; see [Rebuilding your local database](#rebuilding-your-local-database) |
| Procedures fail to create             | Run with Workbench or the `mysql` client so `DELIMITER` works                          |
