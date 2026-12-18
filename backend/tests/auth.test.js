import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, pool, resetUsers, createUser, login, tokenFor, bearer } from './helpers.js';

let admin;
let mechanic;

beforeAll(async () => {
  await resetUsers();
  admin = await createUser({ name: 'مدير الاختبار', username: 'admin_test', role: 'admin' });
  mechanic = await createUser({ name: 'ميكانيكي الاختبار', username: 'mech_test' });
  await createUser({ name: 'حساب معطل', username: 'disabled_test', isActive: false });
});

afterAll(() => pool.end());

describe('health check', () => {
  it('answers 200 on /', async () => {
    const res = await api().get('/');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('answers 404 on an unknown API path', async () => {
    const res = await api().get('/api/v1/nothing-here');
    expect(res.status).toBe(404);
  });
});

describe('POST /api/v1/auth/login', () => {
  it('refuses missing fields with 400 and names them', async () => {
    const res = await api().post('/api/v1/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => e.field)).toEqual(['username', 'password']);
  });

  it('refuses a wrong password with 401', async () => {
    const res = await login(admin.username, 'wrong-pass');
    expect(res.status).toBe(401);
  });

  it('refuses an unknown user with the same 401', async () => {
    const res = await login('nobody_here', 'secret123');
    expect(res.status).toBe(401);
  });

  it('refuses a disabled account with 403', async () => {
    const res = await login('disabled_test', 'secret123');
    expect(res.status).toBe(403);
  });

  it('logs in and never returns the password', async () => {
    const res = await login(admin.username, admin.password);
    expect(res.status).toBe(200);
    expect(typeof res.body.data.token).toBe('string');
    expect(res.body.data.user.username).toBe(admin.username);
    expect(res.body.data.user).not.toHaveProperty('password');
  });

  it('trims spaces around the username', async () => {
    const res = await login(`  ${admin.username}  `, admin.password);
    expect(res.status).toBe(200);
  });
});

describe('GET /api/v1/auth/me', () => {
  it('needs a token (401)', async () => {
    const res = await api().get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('refuses an invalid token (401)', async () => {
    const res = await api().get('/api/v1/auth/me').set(bearer('not-a-real-token'));
    expect(res.status).toBe(401);
  });

  it('returns the signed-in user', async () => {
    const res = await api().get('/api/v1/auth/me').set(bearer(await tokenFor(mechanic)));
    expect(res.status).toBe(200);
    expect(res.body.data.username).toBe(mechanic.username);
    expect(res.body.data).not.toHaveProperty('password');
  });

  it('refuses a valid token once the account is disabled (403)', async () => {
    const user = await createUser({ username: 'soon_disabled' });
    const token = await tokenFor(user);
    await pool.execute('UPDATE users SET is_active = FALSE WHERE id = ?', [user.id]);

    const res = await api().get('/api/v1/auth/me').set(bearer(token));
    expect(res.status).toBe(403);
  });
});

describe('POST /api/v1/auth/register', () => {
  const newUser = { name: 'فني جديد', username: 'new_mech', password: 'secret456' };

  it('needs a token (401)', async () => {
    const res = await api().post('/api/v1/auth/register').send(newUser);
    expect(res.status).toBe(401);
  });

  it('is for admins only (403 for a mechanic)', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .set(bearer(await tokenFor(mechanic)))
      .send(newUser);
    expect(res.status).toBe(403);
  });

  it('refuses invalid data with 400', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .set(bearer(await tokenFor(admin)))
      .send({ name: 'ab', username: 'x', password: '123', role: 'boss' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => e.field)).toEqual(['name', 'username', 'password', 'role']);
  });

  it('creates a mechanic by default (201), without the password', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .set(bearer(await tokenFor(admin)))
      .send(newUser);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ username: newUser.username, role: 'mechanic' });
    expect(res.body.data).not.toHaveProperty('password');
  });

  it('lets the new user sign in', async () => {
    const res = await login(newUser.username, newUser.password);
    expect(res.status).toBe(200);
  });

  it('refuses a username already taken (409)', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .set(bearer(await tokenFor(admin)))
      .send({ ...newUser, name: 'اسم آخر' });
    expect(res.status).toBe(409);
  });
});
