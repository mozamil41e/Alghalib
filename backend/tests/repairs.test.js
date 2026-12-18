import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, pool, resetUsers, createUser, tokenFor, bearer } from './helpers.js';

const YEAR = new Date().getFullYear();

let admin, mechanic, otherMechanic;
let adminToken, mechanicToken, otherToken;

const validRepair = {
  name_car: 'تويوتا كامري',
  number_car: 'أ ب ج 1234',
  owner: 'محمد أحمد',
  whatsapp_number: '0501234567',
  description: 'تغيير زيت',
};

const createRepair = (token, body = validRepair) =>
  api().post('/api/v1/repairs').set(bearer(token)).send(body);

/** لا يوجد مسار لإضافة البنود بعد، فنضيفها مباشرة في القاعدة */
const addItem = (orderId, item = 'فلتر زيت', unitPrice = 50) =>
  pool.execute('INSERT INTO repair_items (repair_order_id, item, unit_price) VALUES (?, ?, ?)', [
    orderId,
    item,
    unitPrice,
  ]);

beforeAll(async () => {
  await resetUsers();
  admin = await createUser({ name: 'مدير الورشة', username: 'admin_rep', role: 'admin' });
  mechanic = await createUser({ name: 'ميكانيكي أول', username: 'mech_rep' });
  otherMechanic = await createUser({ name: 'ميكانيكي ثان', username: 'mech_rep2' });
  [adminToken, mechanicToken, otherToken] = await Promise.all(
    [admin, mechanic, otherMechanic].map(tokenFor)
  );
});

afterAll(() => pool.end());

describe('access to /api/v1/repairs', () => {
  it('needs a token (401)', async () => {
    const res = await api().get('/api/v1/repairs');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/v1/repairs', () => {
  it('refuses invalid data with 400 and names the fields', async () => {
    const res = await createRepair(mechanicToken, {
      name_car: 'a',
      number_car: '',
      owner: 'ab',
      whatsapp_number: '123',
      description: 5,
    });
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => e.field)).toEqual([
      'name_car',
      'number_car',
      'owner',
      'whatsapp_number',
      'description',
    ]);
  });

  it('creates an order (201): pending, numbered, by the user, trimmed', async () => {
    const res = await createRepair(mechanicToken, { ...validRepair, owner: '  محمد أحمد  ' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      repair_number: `REP-${YEAR}-0001`,
      status: 'pending',
      owner: 'محمد أحمد',
      created_by: mechanic.id,
      closed_by: null,
      total_cost: 0,
    });
  });

  it('numbers the next order 0002', async () => {
    const res = await createRepair(otherToken);
    expect(res.status).toBe(201);
    expect(res.body.data.repair_number).toBe(`REP-${YEAR}-0002`);
  });
});

describe('GET /api/v1/repairs', () => {
  it('shows the admin every order', async () => {
    const res = await api().get('/api/v1/repairs').set(bearer(adminToken));
    expect(res.status).toBe(200);
    expect(res.body.meta.count).toBe(2);
  });

  it('shows a mechanic only their own orders', async () => {
    const res = await api().get('/api/v1/repairs').set(bearer(mechanicToken));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].created_by).toBe(mechanic.id);
  });
});

describe('GET /api/v1/repairs/:id', () => {
  let ownId, othersId;

  beforeAll(async () => {
    const [rows] = await pool.query('SELECT id, created_by FROM repair_orders ORDER BY id');
    ownId = rows.find(r => r.created_by === mechanic.id).id;
    othersId = rows.find(r => r.created_by === otherMechanic.id).id;
  });

  it('refuses an id that is not a positive number (400)', async () => {
    const res = await api().get('/api/v1/repairs/abc').set(bearer(adminToken));
    expect(res.status).toBe(400);
  });

  it('answers 404 for an order that does not exist', async () => {
    const res = await api().get('/api/v1/repairs/999999').set(bearer(adminToken));
    expect(res.status).toBe(404);
  });

  it("refuses another mechanic's order (403)", async () => {
    const res = await api().get(`/api/v1/repairs/${othersId}`).set(bearer(mechanicToken));
    expect(res.status).toBe(403);
  });

  it('returns the mechanic their own order', async () => {
    const res = await api().get(`/api/v1/repairs/${ownId}`).set(bearer(mechanicToken));
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(ownId);
  });

  it('returns any order to the admin', async () => {
    const res = await api().get(`/api/v1/repairs/${othersId}`).set(bearer(adminToken));
    expect(res.status).toBe(200);
  });
});

describe('PATCH /api/v1/repairs/:id', () => {
  let orderId;

  beforeAll(async () => {
    orderId = (await createRepair(mechanicToken)).body.data.id;
  });

  it('refuses an empty change (400)', async () => {
    const res = await api().patch(`/api/v1/repairs/${orderId}`).set(bearer(mechanicToken)).send({});
    expect(res.status).toBe(400);
  });

  it('refuses an unknown status (400)', async () => {
    const res = await api()
      .patch(`/api/v1/repairs/${orderId}`)
      .set(bearer(mechanicToken))
      .send({ status: 'done' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => e.field)).toEqual(['status']);
  });

  it("refuses another mechanic's order (403)", async () => {
    const res = await api()
      .patch(`/api/v1/repairs/${orderId}`)
      .set(bearer(otherToken))
      .send({ name_car: 'هوندا' });
    expect(res.status).toBe(403);
  });

  it('lets the mechanic edit their own order', async () => {
    const res = await api()
      .patch(`/api/v1/repairs/${orderId}`)
      .set(bearer(mechanicToken))
      .send({ name_car: '  هوندا أكورد  ', status: 'in_progress' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name_car: 'هوندا أكورد', status: 'in_progress', closed_by: null });
  });

  it('records who closed it when cancelled', async () => {
    const res = await api()
      .patch(`/api/v1/repairs/${orderId}`)
      .set(bearer(adminToken))
      .send({ status: 'cancelled' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'cancelled', closed_by: admin.id });
  });

  it('answers 404 for an order that does not exist', async () => {
    const res = await api()
      .patch('/api/v1/repairs/999999')
      .set(bearer(adminToken))
      .send({ name_car: 'هوندا' });
    expect(res.status).toBe(404);
  });
});

describe('PATCH /api/v1/repairs/:id/complete', () => {
  let orderId;

  beforeAll(async () => {
    orderId = (await createRepair(mechanicToken)).body.data.id;
  });

  it('refuses an order without items (400)', async () => {
    const res = await api().patch(`/api/v1/repairs/${orderId}/complete`).set(bearer(mechanicToken));
    expect(res.status).toBe(400);
  });

  it("refuses another mechanic's order (403)", async () => {
    await addItem(orderId);
    const res = await api().patch(`/api/v1/repairs/${orderId}/complete`).set(bearer(otherToken));
    expect(res.status).toBe(403);
  });

  it('completes an order with items and records who closed it', async () => {
    const res = await api().patch(`/api/v1/repairs/${orderId}/complete`).set(bearer(mechanicToken));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'completed', closed_by: mechanic.id });
  });

  it('refuses to complete it twice (400)', async () => {
    const res = await api().patch(`/api/v1/repairs/${orderId}/complete`).set(bearer(mechanicToken));
    expect(res.status).toBe(400);
  });

  it('refuses to complete a cancelled order (400)', async () => {
    const id = (await createRepair(mechanicToken)).body.data.id;
    await addItem(id);
    await api().patch(`/api/v1/repairs/${id}`).set(bearer(mechanicToken)).send({ status: 'cancelled' });

    const res = await api().patch(`/api/v1/repairs/${id}/complete`).set(bearer(mechanicToken));
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/v1/repairs/:id', () => {
  it('is for admins only (403 for a mechanic)', async () => {
    const id = (await createRepair(mechanicToken)).body.data.id;
    const res = await api().delete(`/api/v1/repairs/${id}`).set(bearer(mechanicToken));
    expect(res.status).toBe(403);
  });

  it('answers 404 for an order that does not exist', async () => {
    const res = await api().delete('/api/v1/repairs/999999').set(bearer(adminToken));
    expect(res.status).toBe(404);
  });

  it('deletes the order and its items', async () => {
    const id = (await createRepair(mechanicToken)).body.data.id;
    await addItem(id);

    const res = await api().delete(`/api/v1/repairs/${id}`).set(bearer(adminToken));
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ id, deleted: true });

    const [[orders]] = await pool.execute('SELECT COUNT(*) AS n FROM repair_orders WHERE id = ?', [id]);
    const [[items]] = await pool.execute('SELECT COUNT(*) AS n FROM repair_items WHERE repair_order_id = ?', [id]);
    expect(orders.n).toBe(0);
    expect(items.n).toBe(0);
  });
});

describe('repair numbers', () => {
  it('still creates a new order after an earlier one was deleted', async () => {
    const [[first]] = await pool.query('SELECT id FROM repair_orders ORDER BY id LIMIT 1');
    await api().delete(`/api/v1/repairs/${first.id}`).set(bearer(adminToken));

    const res = await createRepair(mechanicToken);
    expect(res.status).toBe(201);
  });
});
