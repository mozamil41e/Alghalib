import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { api, createUser, login, pool, resetDb, signedIn } from './helpers.js';

const USERS = '/api/v1/users';

beforeEach(resetDb);
afterAll(() => pool.end());

describe('access', () => {
  it('is admin-only (rule 5)', async () => {
    const mechanic = await signedIn();
    for (const req of [
      api().get(USERS),
      api().get(`${USERS}/${mechanic.id}`),
      api().patch(`${USERS}/${mechanic.id}`).send({ name: 'تغيير' }),
      api().delete(`${USERS}/${mechanic.id}`),
    ]) {
      const res = await req.set(mechanic.auth);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('FORBIDDEN');
    }
  });

  it('requires a token', async () => {
    expect((await api().get(USERS)).status).toBe(401);
  });
});

describe('GET /users', () => {
  it('lists every user without secrets', async () => {
    const admin = await signedIn({ role: 'admin' });
    await createUser({ username: 'm1' });
    await createUser({ username: 'm2', isActive: false });

    const res = await api().get(USERS).set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ count: 3 });
    for (const user of res.body.data) {
      expect(Object.keys(user).sort()).toEqual(
        ['created_at', 'id', 'is_active', 'name', 'role', 'updated_at', 'username'].sort()
      );
      expect(typeof user.is_active).toBe('boolean');
    }
  });
});

describe('GET /users/:id', () => {
  it('returns one user, 404 for a missing one, 400 for a bad id', async () => {
    const admin = await signedIn({ role: 'admin' });
    expect((await api().get(`${USERS}/${admin.id}`).set(admin.auth)).body.data.id).toBe(admin.id);

    const missing = await api().get(`${USERS}/999999`).set(admin.auth);
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe('USER_NOT_FOUND');

    for (const bad of ['abc', '0', '-1', '1.5', '99999999999']) {
      const res = await api().get(`${USERS}/${bad}`).set(admin.auth);
      expect(res.status, bad).toBe(400);
      expect(res.body.code).toBe('INVALID_ID');
    }
  });
});

describe('PATCH /users/:id', () => {
  it('updates fields', async () => {
    const admin = await signedIn({ role: 'admin' });
    const m = await createUser({ username: 'mech' });
    const res = await api()
      .patch(`${USERS}/${m.id}`)
      .set(admin.auth)
      .send({ name: 'اسم جديد', username: 'mech.new', role: 'admin' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'اسم جديد', username: 'mech.new', role: 'admin' });
  });

  it('needs at least one known field', async () => {
    const admin = await signedIn({ role: 'admin' });
    const m = await createUser();
    for (const body of [{}, { unknown: 1 }]) {
      const res = await api().patch(`${USERS}/${m.id}`).set(admin.auth).send(body);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('NO_FIELDS');
    }
  });

  it('validates values', async () => {
    const admin = await signedIn({ role: 'admin' });
    const m = await createUser();
    const res = await api()
      .patch(`${USERS}/${m.id}`)
      .set(admin.auth)
      .send({ name: '', role: 'receptionist', is_active: 'yes' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => [e.field, e.code])).toEqual([
      ['name', 'REQUIRED'],
      ['role', 'INVALID_VALUE'],
      ['is_active', 'INVALID_TYPE'],
    ]);
  });

  it('rejects a taken username', async () => {
    const admin = await signedIn({ role: 'admin', username: 'boss' });
    const m = await createUser();
    const res = await api().patch(`${USERS}/${m.id}`).set(admin.auth).send({ username: 'boss' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USERNAME_TAKEN');
  });

  it('blocks deactivating or demoting yourself', async () => {
    const admin = await signedIn({ role: 'admin' });
    const off = await api().patch(`${USERS}/${admin.id}`).set(admin.auth).send({ is_active: false });
    expect(off.status).toBe(409);
    expect(off.body.code).toBe('SELF_DEACTIVATE');

    const demote = await api().patch(`${USERS}/${admin.id}`).set(admin.auth).send({ role: 'mechanic' });
    expect(demote.status).toBe(409);
    expect(demote.body.code).toBe('SELF_ROLE_CHANGE');

    // تعديل اسمه ودوره نفسه مسموح
    const ok = await api().patch(`${USERS}/${admin.id}`).set(admin.auth).send({ name: 'المدير', role: 'admin' });
    expect(ok.status).toBe(200);
  });

  it('demotes another admin while one stays active', async () => {
    const admin = await signedIn({ role: 'admin' });
    const other = await createUser({ role: 'admin' });
    const res = await api().patch(`${USERS}/${other.id}`).set(admin.auth).send({ role: 'mechanic' });
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('mechanic');
  });

  it('a new password revokes the old sessions', async () => {
    const admin = await signedIn({ role: 'admin' });
    const m = await signedIn({ username: 'reset.me' });
    const res = await api().patch(`${USERS}/${m.id}`).set(admin.auth).send({ password: 'brandnew1' });
    expect(res.status).toBe(200);

    const old = await api().get('/api/v1/auth/me').set(m.auth);
    expect(old.status).toBe(401);
    expect(old.body.code).toBe('SESSION_REVOKED');
    expect((await login('reset.me', 'brandnew1')).status).toBe(200);
  });

  it('keeps one active admin when two admins deactivate each other at once', async () => {
    const a = await signedIn({ role: 'admin' });
    const b = await signedIn({ role: 'admin' });

    const results = await Promise.all([
      api().delete(`${USERS}/${b.id}`).set(a.auth),
      api().delete(`${USERS}/${a.id}`).set(b.auth),
    ]);
    const statuses = results.map(r => r.status).sort();
    expect(statuses).not.toEqual([200, 200]);
    expect(statuses[0]).toBe(200);
    expect(['LAST_ADMIN', 'ACCOUNT_DISABLED']).toContain(results.find(r => r.status !== 200).body.code);

    const [[{ count }]] = await pool.execute("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND is_active = 1");
    expect(count).toBe(1);
  });
});

describe('DELETE /users/:id (deactivate)', () => {
  it('deactivates, ends sessions, and can be reversed', async () => {
    const admin = await signedIn({ role: 'admin' });
    const m = await signedIn({ username: 'leaving' });

    const res = await api().delete(`${USERS}/${m.id}`).set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.is_active).toBe(false);

    const blocked = await api().get('/api/v1/auth/me').set(m.auth);
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe('ACCOUNT_DISABLED');

    const back = await api().patch(`${USERS}/${m.id}`).set(admin.auth).send({ is_active: true });
    expect(back.body.data.is_active).toBe(true);
    // التوكن القديم سقط عند التعطيل
    expect((await api().get('/api/v1/auth/me').set(m.auth)).body.code).toBe('SESSION_REVOKED');
    expect((await login('leaving', 'secret123')).status).toBe(200);
  });

  it('keeps the user row (orders stay linked to their creator)', async () => {
    const admin = await signedIn({ role: 'admin' });
    const m = await createUser();
    await api().delete(`${USERS}/${m.id}`).set(admin.auth);
    const [[row]] = await pool.execute('SELECT is_active FROM users WHERE id = ?', [m.id]);
    expect(row.is_active).toBe(0);
  });

  it('blocks deactivating yourself', async () => {
    const admin = await signedIn({ role: 'admin' });
    const res = await api().delete(`${USERS}/${admin.id}`).set(admin.auth);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('SELF_DEACTIVATE');
  });
});
