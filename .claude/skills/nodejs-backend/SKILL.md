---
name: nodejs-backend
description: Use for any Alghalib server-side work under backend/ - Express routes, controllers, services, validation, JWT auth and roles (admin, mechanic), business rules for repair orders and items, error codes and Arabic/English messages, transactions, settings, and API tests with Vitest + supertest. Also use when changing the API contract that the React app and the Flutter app consume.
---

# Node.js backend - Alghalib API

Express 5, ES modules, `mysql2/promise` with raw SQL (no ORM), JWT (`jsonwebtoken` + `bcryptjs`),
`helmet`, `cors`, `express-rate-limit`. Code lives in `backend/src/`, tests in `backend/tests/`.
The API is consumed by the React web app (same origin) **and by a Flutter app written by another
developer**: every contract change is a breaking change for him, so document it in `src/modules/docs/api-reference.js` (the single source of the `/docs` page and the Postman collection; a test fails when an error code or endpoint is missing).

## When to use / not use
- **Use:** new or changed endpoints, validation, permissions, business rules, error handling, auth, tests.
- **Don't use for:** table design and migrations (`mysql-database`), hosting and CI (`devops`), UI (`react-frontend`, `ui-ux`).

## Layout
```
backend/src/
  server.js            env check, migrations, first admin, listen, graceful shutdown
  app.js               helmet, cors allow-list, json limit, rate limits, routes, static frontend, errors
  config/env.js        loads backend/.env (override: true) or .env.test; validates required vars
  config/database.js   pool (utf8mb4, timezone 'Z'); refuses tests unless DB_NAME ends with _test
  database/            migrate.js + migrations/NNN-name.js
  i18n/messages.js     { ar: {...}, en: {...} } and t(lang, key, params)
  middlewares/         auth (authenticate), role (restrictTo), language, not-found, error
  modules/<name>/      <name>.routes.js  .controller.js  .service.js  .validation.js
  utils/               ApiError.js, asyncHandler.js, response.js
```
- **routes:** path + middlewares only. **controller:** reads `req`, calls the service, sends the response. **service:** SQL and rules, no `req`/`res`. **validation:** shape, types, lengths; normalizes (trim, phone format) into `req.body`.

## Response contract (never change silently)
- Success: `{ success: true, message, data, meta? }` via `sendSuccess` (200) / `sendCreated` (201).
- Error: `{ success: false, status: 'fail'|'error', code, message, errors? }`; `errors[]` items are `{ field, code, message }`; `stack` only when `NODE_ENV=development`.
- `code` is a stable English constant (`VALIDATION_ERROR`, `INVALID_CREDENTIALS`, `ACCOUNT_DISABLED`, `UNAUTHORIZED`, `TOKEN_EXPIRED`, `FORBIDDEN`, `NOT_FOUND`, `USER_NOT_FOUND`, `USERNAME_TAKEN`, `LAST_ADMIN`, `SELF_DEACTIVATE`, `REPAIR_NOT_FOUND`, `REPAIR_CLOSED`, `REPAIR_NO_ITEMS`, `REPAIR_ALREADY_COMPLETED`, `REPAIR_CANCELLED`, `ITEM_NOT_FOUND`, `INVALID_JSON`, `PAYLOAD_TOO_LARGE`, `RATE_LIMITED`, `INTERNAL_ERROR`). Clients branch on `code`, never on `message`.
- `message` follows `Accept-Language` (`ar` default, `en`), from `i18n/messages.js`. Add both languages for every new key.
- Throw `new ApiError(status, code, { params, errors })` (or the static helpers); never `res.status(...).json` for errors in controllers.

## Auth and roles
- Roles are **only** `admin` and `mechanic` (receptionist was removed on purpose; do not reintroduce).
- `authenticate`: Bearer token, `jwt.verify(token, secret, { algorithms: ['HS256'] })`, reload the user with `pool.execute`, reject if missing, `is_active = 0` (403 `ACCOUNT_DISABLED`) or `token_version` ≠ the token's `tv` (401).
- `restrictTo('admin')` for admin-only routes. Ownership checks (mechanic sees only his orders) live in the service.
- Login: look up the user, **compare the password first** (against a dummy hash when the user does not exist), then check `is_active`. Rate limit applies to `POST /auth/login` only.
- Password change or deactivation increments `token_version` (all old tokens die).

## Business rules (from the owner's spec; each has a test)
1. An order cannot become `completed` without at least one item - enforced by one shared function used by both `PATCH /repairs/:id/complete` and `PATCH /repairs/:id` with `status: completed`.
2. Only the order's creator (or an admin) changes its status or completes it.
3. Admin manages everything: users, all orders, all items, deletes, settings.
4. A mechanic sees only his own orders (list, details, stats, search).
5. A mechanic cannot manage users (`/users` is admin-only).
6. No prices anywhere. Items are `item` (title) + optional `description`.
7. `completed` and `cancelled` are final for a mechanic: no edits, no item changes, no reopening. Admin may reopen (status back to `pending`/`in_progress` clears `closed_by`) or edit.
8. Order numbers `WS-YYYY-NNNNN`, generated inside the creating transaction from `repair_number_sequences`.
9. WhatsApp numbers are Saudi mobiles: accept `5XXXXXXXX`, `05XXXXXXXX`, `9665XXXXXXXX`, `+9665XXXXXXXX`; store `+9665XXXXXXXX`.

## SQL rules
- `pool.execute(sql, params)` (prepared statements) for every application query; never build SQL with user input. Dynamic `SET` lists are built from a fixed allow-list of column names only.
- DDL only in migrations (`conn.query`).
- A read that decides a write runs in a transaction with `SELECT ... FOR UPDATE`:
```js
const conn = await pool.getConnection();
try {
  await conn.beginTransaction();
  const [[order]] = await conn.execute('SELECT id, status, created_by FROM repair_orders WHERE id = ? FOR UPDATE', [id]);
  // ... checks, writes with conn.execute
  await conn.commit();
} catch (err) { await conn.rollback(); throw err; } finally { conn.release(); }
```
- Select explicit columns; never return `password` or `token_version`.

## Validation
- Validate type, required, min and **max length = the column size** (VARCHAR(20) → max 20), or MySQL strict mode turns it into a 500.
- Limits: name 3–100, username 3–50 `^[A-Za-z0-9._-]+$`, password 6–72 (bcrypt reads 72 bytes), name_car 2–100, number_car 2–20, owner 3–100, description ≤ 500, item 2–200, item description ≤ 500, items per create ≤ 50.
- Booleans must be real booleans (`is_active: true`), ids positive integers.
- The error middleware also maps body-parser errors (`entity.parse.failed` → 400 `INVALID_JSON`, `entity.too.large` → 413) and `ER_DATA_TOO_LONG` → 400, `ER_DUP_ENTRY` → 409.

## Endpoints (v1)
Auth: `POST /auth/login`, `POST /auth/register` (admin), `GET /auth/me`, `PATCH /auth/me/password`.
Users (admin): `GET /users`, `GET /users/:id`, `PATCH /users/:id`, `DELETE /users/:id` (deactivate).
Repairs: `GET /repairs?status=&q=`, `GET /repairs/stats`, `GET /repairs/:id` (with `items`), `POST /repairs` (optional `items[]`), `PATCH /repairs/:id`, `PATCH /repairs/:id/complete`, `DELETE /repairs/:id` (admin).
Items: `POST /repairs/:id/items`, `PATCH /repairs/:id/items/:itemId`, `DELETE /repairs/:id/items/:itemId`.
Settings: `GET /settings` (signed in), `PATCH /settings` (admin). Health: `GET /health`.
Docs (admin): `GET /docs` (reference JSON), `GET /docs/postman` (collection download).
All under `/api/v1`. Everything else is the React app (its `/docs` page is admin-only).

## Adding an endpoint (recipe)
1. Validation function (types, lengths, normalization) in `<module>.validation.js`.
2. Service function: ownership + rules + SQL (transaction when a read decides a write).
3. Controller + route (with `authenticate`/`restrictTo`).
4. Messages in both languages; new `code` if a new failure exists.
5. Tests in `backend/tests/<module>.test.js`: success, validation 400, 401, 403 (other mechanic), 404, each rule.
6. Update `src/modules/docs/api-reference.js` (fields, example, errors); the `/docs` page and Postman follow. Tell the mobile developer.

## Tests
- Vitest + supertest against the real `alghalib_test` database (`backend/.env.test` locally, workflow env in CI); global setup runs the migrations on an emptied test DB. Files run one after another.
- Helpers in `tests/helpers.js`: `api()`, `createUser()`, `tokenFor()`, `bearer()`, `resetUsers()`.
- Never point tests at `alghalib_db`: `config/database.js` refuses unless `DB_NAME` ends with `_test`.

## Anti-patterns found in the 2026-12-18 review (do not repeat)
- Business rule checked in one endpoint only (complete) while another (PATCH status) bypassed it.
- `MAX(...) + 1` numbering (race → duplicate → 409).
- Last-admin check without a transaction.
- Login answering 403 "disabled" before checking the password.
- No max lengths → 500 on long input; body-parser errors → 500.
- `cors()` open to every origin; inline scripts on a page served under helmet's CSP.
- Authenticating twice (parent router and nested router).

## Done checklist
- [ ] `npm run lint` clean, `npm test -w backend` green, new rules have tests.
- [ ] Response shape and `code`s unchanged or documented; both languages present.
- [ ] Prepared statements only; transactions where a read decides a write.
- [ ] `api-reference.js` updated for any contract change.
