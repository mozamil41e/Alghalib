import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, pool, resetUsers, createUser, tokenFor, bearer } from './helpers.js';

let admin, mechanic, otherMechanic;
let adminToken, mechanicToken, otherToken;

const validRepair = {
  name_car: 'هيونداي إلنترا',
  number_car: 'د هـ و 5678',
  owner: 'خالد سعيد',
  whatsapp_number: '0551234567',
};

/** ينشئ طلباً عبر الـ API ويرجع معرّفه */
async function newRepair(token) {
  const res = await api().post('/api/v1/repairs').set(bearer(token)).send(validRepair);
  expect(res.status).toBe(201);
  return res.body.data.id;
}

const itemsUrl = repairId => `/api/v1/repairs/${repairId}/items`;

const addItem = (token, repairId, body = { item: 'فلتر زيت', unit_price: 5000 }) =>
  api().post(itemsUrl(repairId)).set(bearer(token)).send(body);

const setStatus = (repairId, status) =>
  pool.execute('UPDATE repair_orders SET status = ? WHERE id = ?', [status, repairId]);

beforeAll(async () => {
  await resetUsers();
  admin = await createUser({ name: 'مدير البنود', username: 'admin_items', role: 'admin' });
  mechanic = await createUser({ name: 'ميكانيكي البنود', username: 'mech_items' });
  otherMechanic = await createUser({ name: 'ميكانيكي آخر', username: 'mech_items2' });
  [adminToken, mechanicToken, otherToken] = await Promise.all(
    [admin, mechanic, otherMechanic].map(tokenFor)
  );
});

afterAll(() => pool.end());

describe('access to /api/v1/repairs/:id/items', () => {
  it('needs a token (401)', async () => {
    const res = await api().post(itemsUrl(1)).send({ item: 'فلتر زيت', unit_price: 100 });
    expect(res.status).toBe(401);
  });

  it('refuses an invalid order id with 400', async () => {
    const res = await addItem(mechanicToken, 'abc');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('معرّف الطلب غير صالح');
  });

  it('answers 404 for an order that does not exist', async () => {
    const res = await addItem(mechanicToken, 999999);
    expect(res.status).toBe(404);
  });

  it("forbids a mechanic from touching another mechanic's order (403)", async () => {
    const repairId = await newRepair(mechanicToken);
    const res = await addItem(otherToken, repairId);
    expect(res.status).toBe(403);
  });
});

describe('POST /api/v1/repairs/:id/items', () => {
  let repairId;
  beforeAll(async () => {
    repairId = await newRepair(mechanicToken);
  });

  it('refuses invalid data with 400 and names the fields', async () => {
    const res = await addItem(mechanicToken, repairId, { item: 'ab', unit_price: -5 });
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => e.field)).toEqual(['item', 'unit_price']);
  });

  it('requires unit_price', async () => {
    const res = await addItem(mechanicToken, repairId, { item: 'فلتر هواء' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([{ field: 'unit_price', message: 'السعر مطلوب' }]);
  });

  it('accepts only a whole number for unit_price (no fractions, no strings)', async () => {
    for (const unit_price of [10.5, '5000']) {
      const res = await addItem(mechanicToken, repairId, { item: 'فلتر هواء', unit_price });
      expect(res.status).toBe(400);
    }
  });

  it('adds an item to own order (201) and trims its name', async () => {
    const res = await addItem(mechanicToken, repairId, { item: '  فلتر زيت  ', unit_price: 5000 });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('تم إضافة البند بنجاح');
    expect(res.body.data).toMatchObject({ repair_order_id: repairId, item: 'فلتر زيت', unit_price: 5000 });
    expect(res.body.data.id).toBeGreaterThan(0);

    const [[row]] = await pool.execute('SELECT item, unit_price FROM repair_items WHERE id = ?', [res.body.data.id]);
    expect(row).toEqual({ item: 'فلتر زيت', unit_price: 5000 });
  });

  it("lets the admin add an item to a mechanic's order", async () => {
    const res = await addItem(adminToken, repairId, { item: 'زيت محرك', unit_price: 12000 });
    expect(res.status).toBe(201);
  });
});

describe('closed orders', () => {
  it('blocks a mechanic from adding items to a completed or cancelled order (400)', async () => {
    for (const status of ['completed', 'cancelled']) {
      const repairId = await newRepair(mechanicToken);
      await setStatus(repairId, status);
      const res = await addItem(mechanicToken, repairId);
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('لا يمكن تعديل بنود طلب مكتمل أو ملغي');
    }
  });

  it('still lets the admin change items of a completed order', async () => {
    const repairId = await newRepair(mechanicToken);
    await setStatus(repairId, 'completed');
    const res = await addItem(adminToken, repairId);
    expect(res.status).toBe(201);
  });

  it('blocks a mechanic from editing or deleting an item once the order is completed', async () => {
    const repairId = await newRepair(mechanicToken);
    const itemId = (await addItem(mechanicToken, repairId)).body.data.id;
    await setStatus(repairId, 'completed');

    const patch = await api()
      .patch(`${itemsUrl(repairId)}/${itemId}`)
      .set(bearer(mechanicToken))
      .send({ unit_price: 1 });
    expect(patch.status).toBe(400);

    const del = await api().delete(`${itemsUrl(repairId)}/${itemId}`).set(bearer(mechanicToken));
    expect(del.status).toBe(400);
  });
});

describe('PATCH /api/v1/repairs/:id/items/:itemId', () => {
  let repairId, itemId;
  beforeAll(async () => {
    repairId = await newRepair(mechanicToken);
    itemId = (await addItem(mechanicToken, repairId)).body.data.id;
  });

  const patchItem = (token, id, body, order = repairId) =>
    api().patch(`${itemsUrl(order)}/${id}`).set(bearer(token)).send(body);

  it('refuses an empty body with 400', async () => {
    const res = await patchItem(mechanicToken, itemId, {});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('لا توجد بيانات للتعديل');
  });

  it('refuses an invalid item id with 400', async () => {
    const res = await patchItem(mechanicToken, 'x', { unit_price: 100 });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('معرّف البند غير صالح');
  });

  it('answers 404 for an item that does not exist', async () => {
    const res = await patchItem(mechanicToken, 999999, { unit_price: 100 });
    expect(res.status).toBe(404);
  });

  it('answers 404 for an item that belongs to another order', async () => {
    const otherRepair = await newRepair(mechanicToken);
    const res = await patchItem(mechanicToken, itemId, { unit_price: 100 }, otherRepair);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('البند غير موجود في هذا الطلب');
  });

  it("forbids another mechanic (403)", async () => {
    const res = await patchItem(otherToken, itemId, { unit_price: 100 });
    expect(res.status).toBe(403);
  });

  it('updates the name and the price', async () => {
    const res = await patchItem(mechanicToken, itemId, { item: ' فلتر وقود ', unit_price: 7500 });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('تم تحديث البند بنجاح');
    expect(res.body.data).toMatchObject({ id: itemId, repair_order_id: repairId, item: 'فلتر وقود', unit_price: 7500 });
  });
});

describe('DELETE /api/v1/repairs/:id/items/:itemId', () => {
  let repairId, itemId;
  beforeAll(async () => {
    repairId = await newRepair(mechanicToken);
    itemId = (await addItem(mechanicToken, repairId)).body.data.id;
  });

  const deleteItem = (token, id, order = repairId) =>
    api().delete(`${itemsUrl(order)}/${id}`).set(bearer(token));

  it('forbids another mechanic (403)', async () => {
    const res = await deleteItem(otherToken, itemId);
    expect(res.status).toBe(403);
  });

  it('answers 404 for an item that belongs to another order', async () => {
    const otherRepair = await newRepair(mechanicToken);
    const res = await deleteItem(mechanicToken, itemId, otherRepair);
    expect(res.status).toBe(404);
  });

  it('deletes the item, then answers 404 for it', async () => {
    const res = await deleteItem(mechanicToken, itemId);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('تم حذف البند بنجاح');
    expect(res.body.data).toEqual({ id: itemId, deleted: true });

    const [[{ n }]] = await pool.execute('SELECT COUNT(*) AS n FROM repair_items WHERE id = ?', [itemId]);
    expect(n).toBe(0);

    const again = await deleteItem(mechanicToken, itemId);
    expect(again.status).toBe(404);
  });
});

describe('completing an order through the API', () => {
  it('completes once an item was added through the items endpoint', async () => {
    const repairId = await newRepair(mechanicToken);

    const before = await api().patch(`/api/v1/repairs/${repairId}/complete`).set(bearer(mechanicToken));
    expect(before.status).toBe(400);

    await addItem(mechanicToken, repairId);

    const res = await api().patch(`/api/v1/repairs/${repairId}/complete`).set(bearer(mechanicToken));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'completed', closed_by: mechanic.id });
  });
});
