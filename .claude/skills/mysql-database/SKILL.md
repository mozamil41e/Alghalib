---
name: mysql-database
description: Use for Alghalib database work - the schema of users, repair_orders, repair_items, repair_number_sequences and workshop_settings, migrations run at boot, column types and lengths, foreign keys and indexes, SQL that works on both MySQL 8.4 and MariaDB 12.3, transactions and row locks, order numbering, the test database, and backups.
---

# MySQL / MariaDB - Alghalib

Production runs on Hostinger's MySQL-compatible server; CI tests **MySQL 8.4 and MariaDB 12.3**;
locally MySQL 26.7 (`C:/mysql-26.7.0-winx64`, datadir `C:/Users/Dell/mysql-data-26`, port 3306).
Write only SQL that both engines accept. Access is `mysql2/promise` with raw SQL.

## When to use / not use
- **Use:** new tables or columns, migrations, indexes, queries with joins/filters, locking, numbering, backups.
- **Don't use for:** request validation and API shape (`nodejs-backend`), hosting setup (`devops`).

## Databases
| Name | Use | Who |
|---|---|---|
| `alghalib_db` | local development (owner's test data) | `alghalib_user` (rights on this DB) |
| `alghalib_test` | automated tests, emptied on every run | `alghalib_user` (granted) / CI root |
| production | Hostinger, credentials only in hPanel | the app |

Never run tests or destructive scripts on `alghalib_db` or production. The pool refuses tests
unless `DB_NAME` ends with `_test`.

## Schema (v2)
```sql
users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,                 -- bcrypt hash
  role ENUM('admin','mechanic') NOT NULL DEFAULT 'mechanic',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  token_version INT UNSIGNED NOT NULL DEFAULT 0,  -- bumped on password change / deactivation
  created_at, updated_at TIMESTAMP
)
repair_orders (
  id, repair_number VARCHAR(20) UNIQUE,           -- WS-2026-00001
  name_car VARCHAR(100), number_car VARCHAR(20), owner VARCHAR(100),
  whatsapp_number VARCHAR(13),                    -- +9665XXXXXXXX
  description VARCHAR(500) NULL,
  status ENUM('pending','in_progress','completed','cancelled') DEFAULT 'pending',
  created_by FK users RESTRICT, closed_by FK users SET NULL NULL,
  created_at, updated_at,
  INDEX (status), INDEX (created_by, created_at), INDEX (closed_by)
)
repair_items (
  id, repair_order_id FK repair_orders ON DELETE CASCADE,
  item VARCHAR(200) NOT NULL, description VARCHAR(500) NULL, created_at,
  INDEX (repair_order_id)
)
repair_number_sequences (period_year SMALLINT UNSIGNED PRIMARY KEY, last_number INT UNSIGNED NOT NULL)  -- not `last_value`: reserved in MySQL 8
workshop_settings (id TINYINT UNSIGNED PRIMARY KEY CHECK (id = 1), name, address, phone, updated_at)
schema_migrations (name VARCHAR(100) PRIMARY KEY, applied_at TIMESTAMP)
```
No prices exist anywhere (owner's rule). Engine InnoDB, `utf8mb4` / `utf8mb4_unicode_ci` on every table.

## Rules
- Every relationship has an explicit FK and every FK column an index. Children owned by a parent
  use `ON DELETE CASCADE` (items); references to users use `RESTRICT` (creator) or `SET NULL` (closer).
- Users are never hard-deleted (deactivate), so `RESTRICT` on `created_by` never blocks the app.
- Timestamps are `TIMESTAMP` stored in UTC (pool `timezone: 'Z'`); format for display in the client.
- Text column sizes are part of the API contract: the validation max length equals the column size.
- Composite index order: equality columns first, then the sort column (`created_by, created_at`).
- No functions on indexed columns in `WHERE`; search uses `LIKE ?` with `%term%` bound as a parameter.
- Avoid engine-specific syntax: no `INSERT ... RETURNING`, no `DROP COLUMN IF EXISTS`, no MySQL-only JSON table functions; do not sort `information_schema` results in SQL (MariaDB collation differs).

## Migrations
- `backend/src/database/migrate.js` runs at server start (and in the test global setup):
  takes `GET_LOCK('alghalib_migrations', 60)`, creates `schema_migrations` if missing, runs every
  `migrations/NNN-name.js` not yet recorded, in name order, each `export async function up(conn)`.
- Never edit an applied migration: add the next number. Keep each migration small.
- Destructive changes (drop/rename/narrow) need the owner's approval and a phpMyAdmin export first.
- A failed migration stops the server (better than running on a half-changed schema); fix the
  schema by hand to the state before the migration, then restart.

## Order numbering (no races)
Inside the transaction that inserts the order, on the same connection:
```sql
INSERT INTO repair_number_sequences (period_year, last_number) VALUES (?, LAST_INSERT_ID(1))
  ON DUPLICATE KEY UPDATE last_number = LAST_INSERT_ID(last_number + 1);
SELECT LAST_INSERT_ID() AS n;   -- per connection, read immediately
```
Then `WS-${year}-${String(n).padStart(5, '0')}`. Never `MAX()+1` or `COUNT()+1`.

## Locking
- A read that decides a write: `SELECT ... FOR UPDATE` inside the transaction (order status before
  complete/edit, active admins before deactivating or demoting an admin).
- Keep transactions short; no network calls inside.

## Test database
- Global setup empties `alghalib_test` (drops all tables with FK checks off) and runs the migrations,
  so tests always see the real schema.
- Creating databases needs a privileged account; the local root password is unknown, so admin-level
  statements go through a one-off `--init-file` restart of the local mysqld (then delete the file).

## Backups
- Before any production schema change: hPanel → phpMyAdmin → Export (SQL), keep the file outside the repo.
- Restore drill: import into a scratch database and run the app against it.

## Done checklist
- [ ] Migration added (never edited), runs on an empty DB and on the current schema; tests green on MySQL and MariaDB in CI.
- [ ] FKs, indexes and column sizes match the rules; validation max lengths updated.
- [ ] Portable SQL only; prepared statements in application code.
- [ ] Destructive change approved and backed up.
