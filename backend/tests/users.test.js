import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, pool, resetUsers, createUser, login, tokenFor, bearer } from './helpers.js';

let admin;
let adminToken;
let mechanic;

beforeAll(async () => {
  await resetUsers();
  admin = await createUser({ name: 'مدير الاختبار', username: 'admin_users', role: 'admin' });
  mechanic = await createUser({ name: 'ميكانيكي الاختبار', username: 'mech_users' });
  adminToken = await tokenFor(admin);
});

afterAll(() => pool.end());

describe('access to /api/v1/users', () => {
  it('needs a token (401)', async () => {
    const res = await api().get('/api/v1/users');
    expect(res.status).toBe(401);
  });

  it('is for admins only (403 for a mechanic)', async () => {
    const res = await api().get('/api/v1/users').set(bearer(await tokenFor(mechanic)));
    expect(res.status).toBe(403);
  });
});

describe('GET /api/v1/users', () => {
  it('lists the users with their count, never the passwords', async () => {
    const res = await api().get('/api/v1/users').set(bearer(adminToken));
    expect(res.status).toBe(200);
    expect(res.body.meta.count).toBe(res.body.data.length);
    expect(res.body.data.map(u => u.username)).toEqual(
      expect.arrayContaining([admin.username, mechanic.username])
    );
    res.body.data.forEach(u => expect(u).not.toHaveProperty('password'));
  });
});

describe('GET /api/v1/users/:id', () => {
  it('refuses an id that is not a positive number (400)', async () => {
    const res = await api().get('/api/v1/users/abc').set(bearer(adminToken));
    expect(res.status).toBe(400);
  });

  it('answers 404 for an id that does not exist', async () => {
    const res = await api().get('/api/v1/users/999999').set(bearer(adminToken));
    expect(res.status).toBe(404);
  });

  it('returns one user', async () => {
    const res = await api().get(`/api/v1/users/${mechanic.id}`).set(bearer(adminToken));
    expect(res.status).toBe(200);
    expect(res.body.data.username).toBe(mechanic.username);
  });
});

describe('PATCH /api/v1/users/:id', () => {
  it('refuses an empty change (400)', async () => {
    const res = await api().patch(`/api/v1/users/${mechanic.id}`).set(bearer(adminToken)).send({});
    expect(res.status).toBe(400);
  });

  it('refuses invalid fields (400)', async () => {
    const res = await api()
      .patch(`/api/v1/users/${mechanic.id}`)
      .set(bearer(adminToken))
      .send({ role: 'boss', is_active: 'yes' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => e.field)).toEqual(['role', 'is_active']);
  });

  it('changes the name', async () => {
    const res = await api()
      .patch(`/api/v1/users/${mechanic.id}`)
      .set(bearer(adminToken))
      .send({ name: '  اسم جديد  ' });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('اسم جديد');
  });

  it('changes the password, and only the new one signs in', async () => {
    const res = await api()
      .patch(`/api/v1/users/${mechanic.id}`)
      .set(bearer(adminToken))
      .send({ password: 'changed789' });
    expect(res.status).toBe(200);
    expect((await login(mechanic.username, mechanic.password)).status).toBe(401);
    expect((await login(mechanic.username, 'changed789')).status).toBe(200);
    mechanic.password = 'changed789';
  });

  it('does not let the admin disable their own account (400)', async () => {
    const res = await api()
      .patch(`/api/v1/users/${admin.id}`)
      .set(bearer(adminToken))
      .send({ is_active: false });
    expect(res.status).toBe(400);
  });

  it('does not let the last admin stop being an admin (400)', async () => {
    const res = await api()
      .patch(`/api/v1/users/${admin.id}`)
      .set(bearer(adminToken))
      .send({ role: 'mechanic' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/v1/users/:id (deactivate)', () => {
  it('does not let the admin deactivate themselves (400)', async () => {
    const res = await api().delete(`/api/v1/users/${admin.id}`).set(bearer(adminToken));
    expect(res.status).toBe(400);
  });

  it('answers 404 for an id that does not exist', async () => {
    const res = await api().delete('/api/v1/users/999999').set(bearer(adminToken));
    expect(res.status).toBe(404);
  });

  it('deactivates another user, who then cannot sign in (403)', async () => {
    const res = await api().delete(`/api/v1/users/${mechanic.id}`).set(bearer(adminToken));
    expect(res.status).toBe(200);
    expect(Boolean(res.body.data.is_active)).toBe(false);
    expect((await login(mechanic.username, mechanic.password)).status).toBe(403);
  });
});
