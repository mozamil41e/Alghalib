import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { api, pool, resetDb, signedIn } from './helpers.js';

const SETTINGS = '/api/v1/settings';

let admin;
let mech;

beforeEach(async () => {
  await resetDb();
  admin = await signedIn({ role: 'admin' });
  mech = await signedIn();
});
afterAll(() => pool.end());

describe('GET /settings', () => {
  it('is readable by any signed-in user', async () => {
    const res = await api().get(SETTINGS).set(mech.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ name: 'الغالب', address: null, phone: null, updated_at: expect.any(String) });
  });

  it('requires a token', async () => {
    expect((await api().get(SETTINGS)).status).toBe(401);
  });

  it('is kept in server memory until the admin updates it', async () => {
    await api().get(SETTINGS).set(mech.auth);
    // تعديل مباشر لا يمر بالخادم: النسخة المحفوظة تبقى
    await pool.query("UPDATE workshop_settings SET name = 'من خارج الخادم' WHERE id = 1");
    expect((await api().get(SETTINGS).set(mech.auth)).body.data.name).toBe('الغالب');

    // تعديل المدير يمسحها، فيقرأ الجميع القيمة الجديدة
    await api().patch(SETTINGS).set(admin.auth).send({ phone: '+966 11 000 0000' });
    expect((await api().get(SETTINGS).set(mech.auth)).body.data).toMatchObject({ name: 'من خارج الخادم', phone: '+966 11 000 0000' });
  });
});

describe('PATCH /settings', () => {
  it('lets the admin update the workshop details', async () => {
    const res = await api()
      .patch(SETTINGS)
      .set(admin.auth)
      .send({ name: 'ورشة الغالب', address: 'الرياض - حي السلي', phone: '+966 11 234 5678' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'ورشة الغالب', address: 'الرياض - حي السلي', phone: '+966 11 234 5678' });

    const cleared = await api().patch(SETTINGS).set(admin.auth).send({ address: null });
    expect(cleared.body.data).toMatchObject({ name: 'ورشة الغالب', address: null });
  });

  it('is admin-only', async () => {
    expect((await api().patch(SETTINGS).set(mech.auth).send({ name: 'تغيير' })).status).toBe(403);
  });

  it('validates', async () => {
    const res = await api().patch(SETTINGS).set(admin.auth).send({ name: '', phone: 'call me' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => [e.field, e.code])).toEqual([
      ['name', 'REQUIRED'],
      ['phone', 'INVALID_FORMAT'],
    ]);
    expect((await api().patch(SETTINGS).set(admin.auth).send({})).body.code).toBe('NO_FIELDS');
  });
});
