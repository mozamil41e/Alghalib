import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addItem, api, createOrder, pool, resetDb, signedIn, validOrder } from './helpers.js';

const REPAIRS = '/api/v1/repairs';
const YEAR = new Date(Date.now() + 3 * 3600 * 1000).getUTCFullYear();

let admin;
let mech;
let other;

beforeEach(async () => {
  await resetDb();
  admin = await signedIn({ role: 'admin', name: 'المدير' });
  mech = await signedIn({ name: 'ميكانيكي أول' });
  other = await signedIn({ name: 'ميكانيكي ثان' });
});
afterAll(() => pool.end());

describe('POST /repairs', () => {
  it('creates an order with a WS number, normalized WhatsApp and no prices', async () => {
    const res = await api().post(REPAIRS).set(mech.auth).send(validOrder());
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('تم إنشاء طلب الإصلاح بنجاح');
    expect(res.body.data).toEqual({
      id: expect.any(Number),
      repair_number: `WS-${YEAR}-00001`,
      name_car: 'تويوتا كامري 2020',
      number_car: 'أ ب ج 1234',
      owner: 'محمد أحمد',
      whatsapp_number: '+966551234567',
      description: 'صوت في المحرك',
      status: 'pending',
      created_by: mech.id,
      created_by_name: 'ميكانيكي أول',
      closed_by: null,
      closed_by_name: null,
      items_count: 0,
      items: [],
      created_at: expect.any(String),
      updated_at: expect.any(String),
    });
  });

  it('creates the order with its items in one go', async () => {
    const res = await api()
      .post(REPAIRS)
      .set(mech.auth)
      .send(validOrder({ items: [{ item: 'تغيير زيت', description: 'زيت 5W-30' }, { item: 'فحص فرامل' }] }));
    expect(res.status).toBe(201);
    expect(res.body.data.items_count).toBe(2);
    expect(res.body.data.items.map(i => [i.item, i.description])).toEqual([
      ['تغيير زيت', 'زيت 5W-30'],
      ['فحص فرامل', null],
    ]);
  });

  it('rolls back the order when an item is invalid', async () => {
    const res = await api()
      .post(REPAIRS)
      .set(mech.auth)
      .send(validOrder({ items: [{ item: 'سليم' }, { description: 'بلا عنوان' }] }));
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([
      { field: 'items[1].item', code: 'REQUIRED', message: 'حقل البند مطلوب' },
    ]);
    const [[{ count }]] = await pool.execute('SELECT COUNT(*) AS count FROM repair_orders');
    expect(count).toBe(0);
  });

  it.each([
    ['551234567'],
    ['0551234567'],
    ['966551234567'],
    ['+966 55 123 4567'],
    ['00966-55-123-4567'],
    ['٠٥٥١٢٣٤٥٦٧'],
  ])('accepts the Saudi mobile %s', async phone => {
    const order = await createOrder(mech.auth, { whatsapp_number: phone });
    expect(order.whatsapp_number).toBe('+966551234567');
  });

  it.each([['0123456789'], ['05512345'], ['+201001234567'], ['abc']])('rejects %s as a WhatsApp number', async phone => {
    const res = await api().post(REPAIRS).set(mech.auth).send(validOrder({ whatsapp_number: phone }));
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([
      {
        field: 'whatsapp_number',
        code: 'INVALID_FORMAT',
        message: 'رقم الواتساب يجب أن يكون جوالاً سعودياً: 9 أرقام تبدأ بـ 5',
      },
    ]);
  });

  it('reports every missing field', async () => {
    const res = await api().post(REPAIRS).set(mech.auth).send({});
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => e.field)).toEqual(['name_car', 'number_car', 'owner', 'whatsapp_number']);
  });

  it('turns over-long values into 400, not 500', async () => {
    const res = await api()
      .post(REPAIRS)
      .set(mech.auth)
      .send(validOrder({ number_car: 'x'.repeat(21), description: 'd'.repeat(501), items: [{ item: 'i'.repeat(201) }] }));
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => [e.field, e.code, e.message])).toEqual([
      ['number_car', 'TOO_LONG', 'حقل رقم اللوحة: الحد الأقصى 20 حرفاً'],
      ['description', 'TOO_LONG', 'حقل الوصف: الحد الأقصى 500 حرفاً'],
      ['items[0].item', 'TOO_LONG', 'حقل البند: الحد الأقصى 200 حرفاً'],
    ]);
  });

  it('caps the items per request', async () => {
    const items = Array.from({ length: 51 }, (_, i) => ({ item: `بند ${i}` }));
    const res = await api().post(REPAIRS).set(mech.auth).send(validOrder({ items }));
    expect(res.status).toBe(400);
    expect(res.body.errors[0]).toMatchObject({ field: 'items', code: 'TOO_MANY' });
  });

  it('ignores fields it does not know (no prices, no status on create)', async () => {
    const order = await createOrder(mech.auth, { total_cost: 500, status: 'completed', created_by: admin.id });
    expect(order).not.toHaveProperty('total_cost');
    expect(order.status).toBe('pending');
    expect(order.created_by).toBe(mech.id);
  });

  it('numbers orders in sequence', async () => {
    const numbers = [];
    for (let i = 0; i < 3; i++) numbers.push((await createOrder(mech.auth)).repair_number);
    expect(numbers).toEqual([`WS-${YEAR}-00001`, `WS-${YEAR}-00002`, `WS-${YEAR}-00003`]);
  });

  it('gives 10 simultaneous orders 10 different numbers', async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => api().post(REPAIRS).set(mech.auth).send(validOrder()))
    );
    expect(results.map(r => r.status)).toEqual(Array(10).fill(201));
    const numbers = new Set(results.map(r => r.body.data.repair_number));
    expect(numbers.size).toBe(10);
  });

  it('does not reuse a number after a delete', async () => {
    const first = await createOrder(mech.auth);
    await createOrder(mech.auth);
    await api().delete(`${REPAIRS}/${first.id}`).set(admin.auth);
    expect((await createOrder(mech.auth)).repair_number).toBe(`WS-${YEAR}-00003`);
  });
});

describe('GET /repairs', () => {
  beforeEach(async () => {
    await createOrder(mech.auth, { owner: 'سعيد القحطاني', number_car: 'ABC 111' });
    const done = await createOrder(mech.auth, { owner: 'فهد', number_car: 'XYZ 999' });
    await addItem(mech.auth, done.id);
    await api().patch(`${REPAIRS}/${done.id}/complete`).set(mech.auth);
    await createOrder(other.auth, { owner: 'ناصر 100%' });
  });

  it('shows a mechanic only his orders (rule 4)', async () => {
    const res = await api().get(REPAIRS).set(mech.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.every(o => o.created_by === mech.id)).toBe(true);
  });

  it('shows the admin every order, newest first, with names and item counts', async () => {
    const res = await api().get(REPAIRS).set(admin.auth);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data[0].owner).toBe('ناصر 100%');
    expect(res.body.data[0].created_by_name).toBe('ميكانيكي ثان');
    expect(res.body.data.find(o => o.owner === 'فهد')).toMatchObject({
      items_count: 1,
      status: 'completed',
      closed_by_name: 'ميكانيكي أول',
    });
    expect(res.body.meta).toEqual({ count: 3, total: 3, page: 1, limit: 50, pages: 1 });
    expect(res.body.data[0]).not.toHaveProperty('items');
  });

  it('filters by status and searches owner, plate and number', async () => {
    const completed = await api().get(`${REPAIRS}?status=completed`).set(admin.auth);
    expect(completed.body.data.map(o => o.owner)).toEqual(['فهد']);

    const byOwner = await api().get(REPAIRS).query({ q: 'القحطاني' }).set(admin.auth);
    expect(byOwner.body.data.map(o => o.owner)).toEqual(['سعيد القحطاني']);

    const byPlate = await api().get(REPAIRS).query({ q: 'xyz' }).set(admin.auth);
    expect(byPlate.body.data.map(o => o.owner)).toEqual(['فهد']);

    const byNumber = await api().get(REPAIRS).query({ q: `WS-${YEAR}-00003` }).set(admin.auth);
    expect(byNumber.body.data.map(o => o.owner)).toEqual(['ناصر 100%']);
  });

  it('treats % and _ in the search text literally', async () => {
    const res = await api().get(REPAIRS).query({ q: '%' }).set(admin.auth);
    expect(res.body.data.map(o => o.owner)).toEqual(['ناصر 100%']);
    expect((await api().get(REPAIRS).query({ q: '_' }).set(admin.auth)).body.data).toEqual([]);
  });

  it('keeps search inside the mechanic scope', async () => {
    const res = await api().get(REPAIRS).query({ q: 'ناصر' }).set(mech.auth);
    expect(res.body.data).toEqual([]);
  });

  it('pages the list', async () => {
    const res = await api().get(`${REPAIRS}?limit=2&page=2`).set(admin.auth);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toEqual({ count: 1, total: 3, page: 2, limit: 2, pages: 2 });
  });

  it('keeps newest-first order across pages, inside the mechanic scope', async () => {
    const all = (await api().get(REPAIRS).set(admin.auth)).body.data.map(o => o.id);
    const pages = [];
    for (const page of [1, 2]) pages.push(...(await api().get(`${REPAIRS}?limit=2&page=${page}`).set(admin.auth)).body.data.map(o => o.id));
    expect(pages).toEqual(all);

    const mine = await api().get(`${REPAIRS}?limit=1&page=1`).set(mech.auth);
    expect(mine.body.data.every(o => o.created_by === mech.id)).toBe(true);
    expect(mine.body.meta.total).toBe((await api().get(REPAIRS).set(mech.auth)).body.data.length);
  });

  it('validates the query', async () => {
    const res = await api().get(`${REPAIRS}?status=done&limit=500&page=0`).set(admin.auth);
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => e.field)).toEqual(['status', 'page', 'limit']);
  });
});

describe('GET /repairs/stats', () => {
  it('counts per status, scoped like the list', async () => {
    const a = await createOrder(mech.auth);
    await createOrder(mech.auth);
    await createOrder(other.auth);
    await api().patch(`${REPAIRS}/${a.id}`).set(mech.auth).send({ status: 'in_progress' });

    const mine = await api().get(`${REPAIRS}/stats`).set(mech.auth);
    expect(mine.body.data).toEqual({ total: 2, pending: 1, in_progress: 1, completed: 0, cancelled: 0 });

    const all = await api().get(`${REPAIRS}/stats`).set(admin.auth);
    expect(all.body.data).toEqual({ total: 3, pending: 2, in_progress: 1, completed: 0, cancelled: 0 });
  });

  it('returns zeros when there are no orders', async () => {
    const res = await api().get(`${REPAIRS}/stats`).set(mech.auth);
    expect(res.body.data).toEqual({ total: 0, pending: 0, in_progress: 0, completed: 0, cancelled: 0 });
  });
});

describe('GET /repairs/:id', () => {
  it('returns the order with its items', async () => {
    const order = await createOrder(mech.auth);
    await addItem(mech.auth, order.id, { item: 'تغيير بواجي', description: '4 بواجي' });
    const res = await api().get(`${REPAIRS}/${order.id}`).set(mech.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([
      {
        id: expect.any(Number),
        repair_order_id: order.id,
        item: 'تغيير بواجي',
        description: '4 بواجي',
        created_at: expect.any(String),
      },
    ]);
    expect(res.body.data.items_count).toBe(1);
  });

  it("hides another mechanic's order", async () => {
    const order = await createOrder(other.auth);
    const res = await api().get(`${REPAIRS}/${order.id}`).set(mech.auth);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
    expect((await api().get(`${REPAIRS}/${order.id}`).set(admin.auth)).status).toBe(200);
  });

  it('404 for a missing order, 400 for a bad id', async () => {
    const missing = await api().get(`${REPAIRS}/999999`).set(mech.auth);
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe('REPAIR_NOT_FOUND');
    expect((await api().get(`${REPAIRS}/abc`).set(mech.auth)).body.code).toBe('INVALID_ID');
  });
});

describe('PATCH /repairs/:id', () => {
  it('lets the creator edit his open order', async () => {
    const order = await createOrder(mech.auth);
    const res = await api()
      .patch(`${REPAIRS}/${order.id}`)
      .set(mech.auth)
      .send({ owner: 'مالك جديد', whatsapp_number: '966500000001', description: null, status: 'in_progress' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      owner: 'مالك جديد',
      whatsapp_number: '+966500000001',
      description: null,
      status: 'in_progress',
      closed_by: null,
    });
  });

  it("forbids editing another mechanic's order (rule 2)", async () => {
    const order = await createOrder(other.auth);
    const res = await api().patch(`${REPAIRS}/${order.id}`).set(mech.auth).send({ status: 'cancelled' });
    expect(res.status).toBe(403);
  });

  it('cannot complete through PATCH without an item (rule 1)', async () => {
    const order = await createOrder(mech.auth);
    for (const user of [mech, admin]) {
      const res = await api().patch(`${REPAIRS}/${order.id}`).set(user.auth).send({ status: 'completed' });
      expect(res.status).toBe(409);
      expect(res.body.code).toBe('REPAIR_NO_ITEMS');
    }
  });

  it('completes through PATCH with an item and records who closed it', async () => {
    const order = await createOrder(mech.auth);
    await addItem(mech.auth, order.id);
    const res = await api().patch(`${REPAIRS}/${order.id}`).set(mech.auth).send({ status: 'completed' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'completed', closed_by: mech.id, closed_by_name: 'ميكانيكي أول' });
  });

  it('a closed order is final for the mechanic (rule 7)', async () => {
    const done = await createOrder(mech.auth);
    await addItem(mech.auth, done.id);
    await api().patch(`${REPAIRS}/${done.id}/complete`).set(mech.auth);
    const cancelled = await createOrder(mech.auth);
    await api().patch(`${REPAIRS}/${cancelled.id}`).set(mech.auth).send({ status: 'cancelled' });

    for (const [id, body] of [
      [done.id, { owner: 'تعديل' }],
      [done.id, { status: 'pending' }],
      [cancelled.id, { status: 'in_progress' }],
    ]) {
      const res = await api().patch(`${REPAIRS}/${id}`).set(mech.auth).send(body);
      expect(res.status).toBe(409);
      expect(res.body.code).toBe('REPAIR_CLOSED');
    }
  });

  it('the admin reopens a closed order and closed_by is cleared', async () => {
    const order = await createOrder(mech.auth);
    await addItem(mech.auth, order.id);
    await api().patch(`${REPAIRS}/${order.id}/complete`).set(mech.auth);

    const res = await api().patch(`${REPAIRS}/${order.id}`).set(admin.auth).send({ status: 'in_progress' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'in_progress', closed_by: null, closed_by_name: null });
    // وبعد إعادة الفتح يعدّله صاحبه من جديد
    expect((await api().patch(`${REPAIRS}/${order.id}`).set(mech.auth).send({ owner: 'بعد الفتح' })).status).toBe(200);
  });

  it('the mechanic can cancel his order; cancelled cannot jump to completed', async () => {
    const order = await createOrder(mech.auth);
    await addItem(mech.auth, order.id);
    const cancel = await api().patch(`${REPAIRS}/${order.id}`).set(mech.auth).send({ status: 'cancelled' });
    expect(cancel.body.data).toMatchObject({ status: 'cancelled', closed_by: mech.id });

    const res = await api().patch(`${REPAIRS}/${order.id}`).set(admin.auth).send({ status: 'completed' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('REPAIR_CANCELLED');
  });

  it('the admin edits a completed order without changing its status', async () => {
    const order = await createOrder(mech.auth);
    await addItem(mech.auth, order.id);
    await api().patch(`${REPAIRS}/${order.id}/complete`).set(mech.auth);
    const res = await api()
      .patch(`${REPAIRS}/${order.id}`)
      .set(admin.auth)
      .send({ owner: 'تصحيح الاسم', status: 'completed' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ owner: 'تصحيح الاسم', status: 'completed', closed_by: mech.id });
  });

  it('validates the body', async () => {
    const order = await createOrder(mech.auth);
    const empty = await api().patch(`${REPAIRS}/${order.id}`).set(mech.auth).send({});
    expect(empty.body.code).toBe('NO_FIELDS');

    const bad = await api().patch(`${REPAIRS}/${order.id}`).set(mech.auth).send({ status: 'done', owner: '' });
    expect(bad.status).toBe(400);
    expect(bad.body.errors.map(e => [e.field, e.code])).toEqual([
      ['owner', 'REQUIRED'],
      ['status', 'INVALID_VALUE'],
    ]);
  });
});

describe('PATCH /repairs/:id/complete', () => {
  it('needs at least one item (rule 1)', async () => {
    const order = await createOrder(mech.auth);
    const res = await api().patch(`${REPAIRS}/${order.id}/complete`).set(mech.auth);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('REPAIR_NO_ITEMS');
    expect(res.body.message).toBe('لا يمكن إكمال طلب بدون بند واحد على الأقل');
  });

  it('completes, then refuses to complete again', async () => {
    const order = await createOrder(mech.auth);
    await addItem(mech.auth, order.id);
    const res = await api().patch(`${REPAIRS}/${order.id}/complete`).set(mech.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'completed', closed_by: mech.id });

    for (const user of [mech, admin]) {
      const again = await api().patch(`${REPAIRS}/${order.id}/complete`).set(user.auth);
      expect(again.status).toBe(409);
      expect(again.body.code).toBe('REPAIR_ALREADY_COMPLETED');
    }
  });

  it('refuses a cancelled order', async () => {
    const order = await createOrder(mech.auth);
    await addItem(mech.auth, order.id);
    await api().patch(`${REPAIRS}/${order.id}`).set(mech.auth).send({ status: 'cancelled' });
    const res = await api().patch(`${REPAIRS}/${order.id}/complete`).set(mech.auth);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('REPAIR_CANCELLED');
  });

  it('only the creator or an admin completes it (rule 2)', async () => {
    const order = await createOrder(mech.auth);
    await addItem(mech.auth, order.id);
    expect((await api().patch(`${REPAIRS}/${order.id}/complete`).set(other.auth)).status).toBe(403);

    const res = await api().patch(`${REPAIRS}/${order.id}/complete`).set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.closed_by).toBe(admin.id);
  });
});

describe('DELETE /repairs/:id', () => {
  it('is admin-only and removes the items too', async () => {
    const order = await createOrder(mech.auth);
    await addItem(mech.auth, order.id);

    const denied = await api().delete(`${REPAIRS}/${order.id}`).set(mech.auth);
    expect(denied.status).toBe(403);

    const res = await api().delete(`${REPAIRS}/${order.id}`).set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ id: order.id, deleted: true });

    const [[{ count }]] = await pool.execute('SELECT COUNT(*) AS count FROM repair_items WHERE repair_order_id = ?', [
      order.id,
    ]);
    expect(count).toBe(0);
    expect((await api().delete(`${REPAIRS}/${order.id}`).set(admin.auth)).body.code).toBe('REPAIR_NOT_FOUND');
  });
});
