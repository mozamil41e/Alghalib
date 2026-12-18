import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import { api, bearer, createUser, login, pool, resetDb, signedIn, tokenFor } from './helpers.js';

const ME = '/api/v1/auth/me';

beforeEach(resetDb);
afterAll(() => pool.end());

describe('POST /auth/login', () => {
  it('returns a token and the public user', async () => {
    const user = await createUser({ name: 'سالم', username: 'salem' });
    const res = await login('salem', 'secret123');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('تم تسجيل الدخول بنجاح');
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toEqual({
      id: user.id,
      name: 'سالم',
      username: 'salem',
      role: 'mechanic',
      is_active: true,
      created_at: expect.any(String),
      updated_at: expect.any(String),
    });
  });

  it('signs HS256 with sub and tv only', async () => {
    const user = await createUser();
    const token = await tokenFor(user);
    const decoded = jwt.decode(token, { complete: true });
    expect(decoded.header.alg).toBe('HS256');
    expect(decoded.payload).toMatchObject({ sub: String(user.id), tv: 0 });
    expect(decoded.payload).not.toHaveProperty('role');
  });

  it('answers in English with the same code when asked', async () => {
    const res = await api()
      .post('/api/v1/auth/login')
      .set('Accept-Language', 'en-US,en;q=0.9')
      .send({ username: 'nobody', password: 'whatever' });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
    expect(res.body.message).toBe('Incorrect username or password');
    expect(res.headers['content-language']).toBe('en');
  });

  it('rejects a wrong password and an unknown user the same way', async () => {
    await createUser({ username: 'ali' });
    const wrong = await login('ali', 'nope-nope');
    const unknown = await login('ghost', 'nope-nope');
    for (const res of [wrong, unknown]) {
      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({ success: false, status: 'fail', code: 'INVALID_CREDENTIALS' });
    }
  });

  it('does not reveal a disabled account to someone without its password', async () => {
    await createUser({ username: 'off', isActive: false });
    const res = await login('off', 'wrong-password');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('tells the owner of a disabled account that it is disabled', async () => {
    await createUser({ username: 'off', isActive: false });
    const res = await login('off', 'secret123');
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('ACCOUNT_DISABLED');
  });

  it('validates the body', async () => {
    const res = await api().post('/api/v1/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(res.body.errors).toEqual([
      { field: 'username', code: 'REQUIRED', message: 'حقل اسم المستخدم مطلوب' },
      { field: 'password', code: 'REQUIRED', message: 'حقل كلمة المرور مطلوب' },
    ]);
  });
});

describe('authenticate', () => {
  it('requires a token', async () => {
    const res = await api().get(ME);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('rejects a malformed token', async () => {
    const res = await api().get(ME).set(bearer('not-a-jwt'));
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_TOKEN');
  });

  it('rejects a token signed with another secret or algorithm', async () => {
    const user = await createUser();
    const forged = jwt.sign({ tv: 0 }, 'another-secret-another-secret-12345', { subject: String(user.id) });
    const unsigned = jwt.sign({ tv: 0 }, null, { algorithm: 'none', subject: String(user.id) });
    for (const token of [forged, unsigned]) {
      const res = await api().get(ME).set(bearer(token));
      expect(res.status).toBe(401);
      expect(res.body.code).toBe('INVALID_TOKEN');
    }
  });

  it('reports an expired token', async () => {
    const user = await createUser();
    const token = jwt.sign({ tv: 0 }, process.env.JWT_SECRET, { subject: String(user.id), expiresIn: -10 });
    const res = await api().get(ME).set(bearer(token));
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_EXPIRED');
  });

  it('blocks a user disabled after signing in', async () => {
    const user = await signedIn();
    await pool.execute('UPDATE users SET is_active = 0 WHERE id = ?', [user.id]);
    const res = await api().get(ME).set(user.auth);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('ACCOUNT_DISABLED');
  });
});

describe('GET /auth/me', () => {
  it('returns the signed-in user without secrets', async () => {
    const user = await signedIn({ role: 'admin', username: 'boss' });
    const res = await api().get(ME).set(user.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: user.id, username: 'boss', role: 'admin', is_active: true });
    expect(res.body.data).not.toHaveProperty('password');
    expect(res.body.data).not.toHaveProperty('token_version');
  });
});

describe('POST /auth/register', () => {
  const REGISTER = '/api/v1/auth/register';

  it('lets an admin create a mechanic (default role)', async () => {
    const admin = await signedIn({ role: 'admin' });
    const res = await api()
      .post(REGISTER)
      .set(admin.auth)
      .send({ name: '  خالد  ', username: 'khaled', password: 'secret123' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: 'خالد', username: 'khaled', role: 'mechanic', is_active: true });
    expect((await login('khaled', 'secret123')).status).toBe(200);
  });

  it('lets an admin create another admin', async () => {
    const admin = await signedIn({ role: 'admin' });
    const res = await api()
      .post(REGISTER)
      .set(admin.auth)
      .send({ name: 'مدير ثان', username: 'admin2', password: 'secret123', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('admin');
  });

  it('has no receptionist role', async () => {
    const admin = await signedIn({ role: 'admin' });
    const res = await api()
      .post(REGISTER)
      .set(admin.auth)
      .send({ name: 'موظف', username: 'desk', password: 'secret123', role: 'receptionist' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([
      { field: 'role', code: 'INVALID_VALUE', message: 'حقل الدور يجب أن يكون أحد: admin, mechanic' },
    ]);
  });

  it('rejects a taken username, ignoring case', async () => {
    const admin = await signedIn({ role: 'admin' });
    await createUser({ username: 'omar' });
    const res = await api()
      .post(REGISTER)
      .set(admin.auth)
      .send({ name: 'عمر', username: 'OMAR', password: 'secret123' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USERNAME_TAKEN');
  });

  it('validates username format and password length in bytes', async () => {
    const admin = await signedIn({ role: 'admin' });
    const res = await api()
      .post(REGISTER)
      .set(admin.auth)
      .send({ name: 'اسم', username: 'with space', password: 'ك'.repeat(37) }); // 74 بايت
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => [e.field, e.code])).toEqual([
      ['username', 'INVALID_FORMAT'],
      ['password', 'TOO_LONG'],
    ]);
  });

  it('is admin-only', async () => {
    const mechanic = await signedIn();
    const res = await api()
      .post(REGISTER)
      .set(mechanic.auth)
      .send({ name: 'اسم', username: 'x1y2z3', password: 'secret123' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });
});

describe('PATCH /auth/me/password', () => {
  const PASSWORD = '/api/v1/auth/me/password';

  it('rejects a wrong current password', async () => {
    const user = await signedIn();
    const res = await api()
      .patch(PASSWORD)
      .set(user.auth)
      .send({ current_password: 'wrong-one', new_password: 'newpass123' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('WRONG_CURRENT_PASSWORD');
  });

  it('changes the password, returns a new token and revokes the old ones', async () => {
    const user = await signedIn({ username: 'nora' });
    const res = await api()
      .patch(PASSWORD)
      .set(user.auth)
      .send({ current_password: 'secret123', new_password: 'newpass123' });

    expect(res.status).toBe(200);
    const fresh = res.body.data.token;
    expect((await api().get(ME).set(bearer(fresh))).status).toBe(200);

    const old = await api().get(ME).set(user.auth);
    expect(old.status).toBe(401);
    expect(old.body.code).toBe('SESSION_REVOKED');

    expect((await login('nora', 'secret123')).status).toBe(401);
    expect((await login('nora', 'newpass123')).status).toBe(200);
  });

  it('validates the new password', async () => {
    const user = await signedIn();
    const res = await api().patch(PASSWORD).set(user.auth).send({ current_password: 'secret123', new_password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0]).toMatchObject({ field: 'new_password', code: 'TOO_SHORT' });
  });
});
