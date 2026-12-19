---
name: react-frontend
description: Use for any Alghalib web app work under frontend/ - React (Vite, JavaScript) pages and components, react-router routes and role guards, the axios client and its interceptors, the auth context and "remember me", Arabic/English translations and direction, forms and API field errors, the printable report, and frontend tests with Vitest + Testing Library. Visual rules come from the ui-ux skill.
---

# React frontend - Alghalib web app

Vite + React (JavaScript/JSX), `react-router-dom`, `axios`, Tailwind CSS v4 with the tokens of the
`ui-ux` skill. Built into `frontend/dist`, served by Express on the same origin as `/api/v1`.

## When to use / not use
- **Use:** pages, components, routing, API calls, session, translations, forms, report page, tests.
- **Don't use for:** colors/spacing/component look (`ui-ux`), API behavior (`nodejs-backend`).

## Layout
```
frontend/src/
  main.jsx, App.jsx            providers + routes
  services/api.js              axios instance + interceptors
  services/{auth,users,repairs,settings}.js   one function per endpoint, return response.data
  context/AuthContext.jsx      user, token, login(remember), logout, refresh
  context/I18nContext.jsx      lang, dir, t(key, params), setLang
  i18n/ar.json, en.json        same keys in both files
  components/                  Layout, BottomNav, TopBar, StatusBadge, OrderCard, ItemCard, FormField, ...
  pages/                       LoginPage, OrdersPage, RepairCreatePage, RepairDetailsPage, ReportPage,
                               AccountPage, admin/UsersPage, admin/UserFormPage, admin/SettingsPage, NotFoundPage
  utils/                       errors.js, format.js, phone.js, icons.js (direction-aware icons)
  styles/app.css               Tailwind import + @theme tokens
```

## API client
```js
const api = axios.create({ baseURL: '/api/v1', timeout: 15000 });
api.interceptors.request.use(cfg => {
  const token = session.getToken();
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  cfg.headers['Accept-Language'] = i18n.getLang();   // server answers in the UI language
  return cfg;
});
api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401 && !err.config.skipAuthRedirect) session.expire(); // clear + go to /login
  return Promise.reject(normalizeError(err));       // { status, code, message, fieldErrors }
});
```
- Relative `baseURL`: in dev the Vite proxy forwards `/api` to the backend (`BACKEND_PORT`, default 3000); in production it is the same origin, so no CORS is involved.
- Branch on `error.code` (stable), show `error.message` (already translated by the server).
- `fieldErrors` = `errors[]` mapped by `field`, shown under each input.

## Session
- Token in `localStorage` when "تذكرني على هذا الجهاز" is checked, otherwise `sessionStorage`.
- On start: if a token exists, call `GET /auth/me`; until it answers show a full-screen loader, not the login page.
- `logout()` clears storage and state and navigates to `/login`. A 401 from any call does the same.
- After `PATCH /auth/me/password` the server returns a new token: store it (old tokens are revoked).

## Routes and guards
| Path | Guard |
|---|---|
| `/login` | public (signed-in users are redirected to `/`) |
| `/` | signed in: orders list (own for mechanic, all for admin) |
| `/repairs/new`, `/repairs/:id`, `/repairs/:id/report`, `/account` | signed in |
| `/admin/users`, `/admin/users/new`, `/admin/users/:id`, `/admin/settings` | admin only |
| `*` | not found |
- `ProtectedRoute` (signed in) and `RoleRoute role="admin"`. The server still enforces every rule;
  the guards only avoid showing screens that would fail.
- Hide actions the user cannot do (e.g. mechanic on a completed order sees no edit buttons) using
  the same rules as the server (`canEditOrder(user, order)` in one helper).

## Translations and direction
- `t('orders.count', { n })`; keys grouped by screen; both JSON files have identical keys (a test checks it).
- `setLang` saves the choice and sets `<html lang dir>`; layout uses logical Tailwind utilities only.
- Dates via `Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-GB', ...)` (Latin digits, like the design).

## Data fetching pattern
- Small `useAsync`/`useApi` hook: `{ data, error, loading, reload }`; pages render skeleton → data | empty | error with retry.
- After a mutation, update local state from the response (the API returns the changed object) or reload; disable the submit button while pending.
- Search input is debounced (300ms) and sent as `?q=`; status chips send `?status=`.

## Client cache (`services/cache.js`)
- In memory only, never on the device. `session.clear()` empties it on every sign-in, sign-out and expiry, so the next user on a shared phone never sees the previous user's data. Tests clear it in `tests/setup.js`.
- Stale-while-revalidate: `useAsync(fn, deps, { cacheKey })` shows the saved copy at once and refreshes in the background. Render the skeleton only when loading **and** nothing is saved.
- An error of 404/403 wins over a saved copy (the order was deleted or is no longer allowed).
- After a mutation call `rememberOrder(order)` (updates the order and every saved list it appears in, drops stats); after a create or delete call `forgetLists()`.
- Workshop settings: fetched once per session by `settingsApi.get()` (concurrent calls share one request); `settingsApi.update` stores the new values.
- The orders list cancels the previous request (`AbortController`, `signal`) when the query changes; a cancelled request comes back as code `CANCELED` and is ignored.
- Use the fixed `keys` from `cache.js`, never ad-hoc key strings.
- Why: about 160 ms of every request is the hop from Hostinger's edge to the app (measured 2026-12-19), so fewer requests helps more than faster queries.

## Report, share, WhatsApp
- `/repairs/:id/report` renders the A4 sheet from the order + `GET /settings`; "طباعة"/"حفظ PDF" call `window.print()` with print CSS.
- Share: `navigator.share({ title, text, url })` when available, else copy the link.
- WhatsApp: `https://wa.me/${phone without +}?text=${encodeURIComponent(summary)}` in a new tab (`rel="noopener"`).

## Security constraints
- The server sends a strict CSP (`script-src 'self'`): no inline scripts, no `onclick` attributes in HTML, no CDN scripts or fonts (fonts/icons come from npm).
- Never render API text with `dangerouslySetInnerHTML`.

## Tests (Vitest + @testing-library/react + jsdom)
- Mock the service layer (not axios internals); test behavior: login success/failure messages,
  guards redirect by role, complete button disabled with reason when there are no items, add/delete
  item updates the list, language switch flips `dir`, ar/en keys identical.
- `npm test -w frontend`, `npm run build -w frontend` must pass before a push.

## Done checklist
- [ ] Uses `services/*` (no raw axios in pages); errors shown per field and in general.
- [ ] Both languages, both directions; texts from the i18n files only.
- [ ] Loading, empty, error states; buttons disabled while submitting.
- [ ] Tests and build pass; no console errors; no inline scripts.

## API docs page (`/docs`)
- Route `/docs` behind the admin guard: not signed in → `/login` then back to `/docs`; a mechanic → forbidden screen.
- Content from `GET /api/v1/docs` (admin-only), never bundled: the JS bundle is public, the docs are not.
- Same design system as the app (ui-ux skill): groups as sections, endpoint cards with method chip, path (LTR island), access badge, fields table, example request/response (`<pre dir="ltr">`), error codes; search box; follows the UI language (`title.ar` / `title.en`).
- "Download Postman" fetches `/api/v1/docs/postman` with the token as a blob and saves it (a plain link would carry no token).
