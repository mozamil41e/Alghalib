import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { api, pool, resetDb, signedIn } from './helpers.js';
import { messages } from '../src/i18n/messages.js';
import { ERROR_STATUS } from '../src/modules/docs/api-reference.js';

beforeEach(resetDb);
afterAll(() => pool.end());

const DOCS = '/api/v1/docs';

describe('access', () => {
  it('requires a signed-in admin', async () => {
    expect((await api().get(DOCS)).status).toBe(401);
    expect((await api().get(`${DOCS}/postman`)).status).toBe(401);

    const mech = await signedIn();
    const res = await api().get(DOCS).set(mech.auth);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
    expect((await api().get(`${DOCS}/postman`).set(mech.auth)).status).toBe(403);
  });
});

describe('GET /docs', () => {
  it('returns the reference with every error code and both languages', async () => {
    const admin = await signedIn({ role: 'admin' });
    const res = await api().get(DOCS).set(admin.auth);
    expect(res.status).toBe(200);
    const ref = res.body.data;
    expect(ref.base_url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/api\/v1$/);
    expect(ref.groups.map(g => g.id)).toEqual(['health', 'auth', 'users', 'repairs', 'items', 'settings']);
    for (const err of ref.errors) {
      expect(err.message.ar, err.code).toEqual(expect.any(String));
      expect(err.message.en, err.code).toEqual(expect.any(String));
    }
  });

  it('documents every endpoint and lists only known error codes', async () => {
    const admin = await signedIn({ role: 'admin' });
    const ref = (await api().get(DOCS).set(admin.auth)).body.data;
    const documented = ref.groups.flatMap(g => g.endpoints.map(e => `${e.method} ${e.path}`)).sort();
    expect(documented).toEqual(
      [
        'GET /health',
        'POST /auth/login',
        'GET /auth/me',
        'PATCH /auth/me/password',
        'POST /auth/register',
        'GET /users',
        'GET /users/:id',
        'PATCH /users/:id',
        'DELETE /users/:id',
        'GET /repairs',
        'GET /repairs/stats',
        'GET /repairs/:id',
        'POST /repairs',
        'PATCH /repairs/:id',
        'PATCH /repairs/:id/complete',
        'DELETE /repairs/:id',
        'POST /repairs/:id/items',
        'PATCH /repairs/:id/items/:itemId',
        'DELETE /repairs/:id/items/:itemId',
        'GET /settings',
        'PATCH /settings',
      ].sort()
    );
    for (const endpoint of ref.groups.flatMap(g => g.endpoints)) {
      for (const code of endpoint.errors) expect(ERROR_STATUS, `${endpoint.id}: ${code}`).toHaveProperty(code);
    }
  });

  it('has a status for every error code the API can send', () => {
    const codes = Object.keys(messages.ar).filter(k => /^[A-Z_]+$/.test(k));
    expect(Object.keys(ERROR_STATUS).sort()).toEqual(codes.sort());
  });
});

describe('GET /docs/postman', () => {
  it('downloads a collection that saves the token after login', async () => {
    const admin = await signedIn({ role: 'admin' });
    const res = await api().get(`${DOCS}/postman`).set(admin.auth).buffer(true).parse((r, cb) => {
      let data = '';
      r.on('data', c => (data += c));
      r.on('end', () => cb(null, data));
    });
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toContain('Alghalib-Postman-Collection.json');
    const collection = JSON.parse(res.body);
    expect(collection.info.schema).toContain('v2.1.0');
    const requests = collection.item.flatMap(g => g.item);
    expect(requests).toHaveLength(21);
    const loginReq = requests.find(r => r.name.startsWith('POST /auth/login'));
    expect(loginReq.request.auth).toEqual({ type: 'noauth' });
    expect(loginReq.event[0].script.exec.join('\n')).toContain("collectionVariables.set('token'");
    expect(JSON.stringify(collection)).not.toMatch(/unit_price|total_cost|receptionist/);
  });
});

