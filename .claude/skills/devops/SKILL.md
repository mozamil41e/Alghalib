---
name: devops
description: Use for Alghalib delivery and operations - the branch → test → CI → merge workflow, GitHub Actions CI, Hostinger auto-deploy from master, hPanel build/start commands and environment variables, local MySQL and the test database, environment files, migrations at boot, first admin, backups, rollback, and post-deploy checks.
---

# DevOps - Alghalib

- Repository: `github.com/mozamil41e/Alghalib` (public), default branch `master`.
- **Every push to `master` deploys to Hostinger** (`https://giddy-yellow-newt-97.hostingersite.com/`). CI only verifies; it never deploys.
- One Node app serves the API (`/api/v1`) and the React build. The API docs are a page of the React app (`/docs`), admin-only; its content comes from `GET /api/v1/docs` and the Postman file from `GET /api/v1/docs/postman` (both admin-only). There is no public docs page.

## When to use / not use
- **Use:** CI changes, releases, hPanel settings, env vars, local DB setup, backups, incidents.
- **Don't use for:** code inside the app (`nodejs-backend`, `react-frontend`), schema design (`mysql-database`).

## Workflow for every change (owner-approved)
1. Branch from `master` (`feat/...`, `fix/...`).
2. Code + tests. Locally: `npm run lint`, `npm test`, `npm run build`.
3. Commit; push the branch **only with the owner's OK**; wait for CI (all jobs green).
4. Owner tries it locally when it changes behavior.
5. **With the owner's OK:** fast-forward `master` to the branch and push → Hostinger deploys (~10-30 s).
6. Check the live site (below) and report what was checked.
Never push to `master` directly without that approval; never deploy a red CI.

## Repository layout (npm workspaces)
```
package.json   workspaces [backend, frontend]; scripts dev/build/start/test/lint
backend/       API (src/, tests/), backend/.env (local only)
frontend/      React app → frontend/dist
```
- Root scripts: `npm run dev` (both), `npm run build` (frontend), `npm start` (backend server, serves `frontend/dist`), `npm test` (all workspaces), `npm run lint` (oxlint over the repo).

## Hostinger (hPanel → Websites → Node.js app)
- Node 22 or 24 (CI tests both). Build command `npm run build`; start command `npm start` (entry `backend/src/server.js`).
- Environment variables (never in the repo):

| Variable | Notes |
|---|---|
| `NODE_ENV` | `production` |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Hostinger database |
| `JWT_SECRET` | ≥ 32 random characters; changing it logs everyone out |
| `JWT_EXPIRES_IN` | default `7d` |
| `TRUST_PROXY` | number of proxies in front of the app (verified after deploy) |
| `ADMIN_NAME`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | first start only: create the first admin when `users` is empty, then **delete them** |
- The server validates required variables at start and exits with a clear message if one is missing.
- The app directory is rebuilt on deploy: nothing written to disk survives (no uploads on disk).

## Post-deploy checks
- `GET /api/v1/health` 200; `/` serves the React app; `GET /api/v1/docs` without a token is 401; `/docs` opens the sign-in page, then the docs for an admin.
- `GET /api/v1/auth/me` without a token → 401; an unknown login → 401 (database reachable).
- Do not create data in production to test; the owner tries real flows.

## CI (.github/workflows/ci.yml)
- `backend` job matrix: Node 22/24 × MySQL 8.4 / MariaDB 12.3.3 service containers; steps: `npm ci`, `npm audit --omit=dev --audit-level=high`, `npm run lint`, `npm test -w backend`. DB credentials in the workflow are throwaway container values, not secrets.
- `frontend` job: `npm ci`, `npm test -w frontend`, `npm run build -w frontend`.
- Read results without a token: `GET https://api.github.com/repos/mozamil41e/Alghalib/actions/runs?branch=<b>&per_page=5`, then `/runs/<id>/jobs`. Unauthenticated limit is 60 requests/hour: poll every 30-60 s, not faster.

## Local environment (owner's Windows machine)
- MySQL: `"C:/mysql-26.7.0-winx64/bin/mysqld.exe" --datadir="C:/Users/Dell/mysql-data-26" --port=3306 --console` (run in background; C: has little free space, watch it).
- Windows **user** variables define `DB_*` for another project, so `backend/src/config/env.js` loads `backend/.env` with `override: true`; tests load `backend/.env.test` (`DB_NAME=alghalib_test`). Both files are git-ignored. Never print their passwords.
- `alghalib_user` has rights on `alghalib_db` and `alghalib_test` only; the root password is unknown (admin statements need a one-off `--init-file` restart).
- Ports: backend `PORT` from `backend/.env` (spec default 3000; this machine uses 3001), Vite 5173 (`BACKEND_PORT` tells the dev proxy where the API is).
- Never touch other projects' databases or folders on this machine.

## Migrations and first admin
- Migrations run at server start under a DB lock; a failure stops the server (see `mysql-database`).
- First admin: env vars above, or locally `npm run create-admin -w backend`.

## Backups and rollback
- Before a deploy that changes the schema: phpMyAdmin export of the production DB (owner keeps it).
- Code rollback: `git revert <commit>` on a branch → CI → fast-forward `master` → push. Only revert to code that works with the current schema; otherwise restore the export first.

## Known pitfalls
- Git on Windows rewrites line endings in the working copy (CRLF warnings are harmless; `.gitattributes` keeps LF in the repo).
- Vitest's experimental `fsModuleCache` is disabled (a stale entry broke local runs).
- `trust proxy` must match Hostinger's proxy hops or rate limits are keyed on the proxy address.

## Done checklist
- [ ] Lint, tests and build green locally; CI green on the branch.
- [ ] Owner approved the merge; deploy verified with the post-deploy checks.
- [ ] No secret in commits, logs or messages; env changes documented here.
