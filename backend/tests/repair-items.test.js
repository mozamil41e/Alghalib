import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addItem, api, createOrder, pool, resetDb, signedIn } from './helpers.js';

const items = id => `/api/v1/repairs/${id}/items`;

let admin;
let mech;
let other;
let order;

beforeEach(async () => {
  await resetDb();
  admin = await signedIn({ role: 'admin' });
  mech = await signedIn();
  other = await signedIn();
  order = await createOrder(mech.auth);
});
afterAll(() => pool.end());

async function complete(o = order) {
  const res = await api().patch(`/api/v1/repairs/${o.id}/complete`).set(mech.auth);
  expect(res.status).toBe(200);
}

describe('POST /repairs/:id/items', () => {
  it('adds an item with a title and an optional description, no price', async () => {
    const res = await api().post(items(order.id)).set(mech.auth).send({ item: ' تغيير فلتر ', description: 'فلتر هواء', unit_price: 50 });
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: expect.any(Number),
      repair_order_id: order.id,
      item: 'تغيير فلتر',
      description: 'فلتر هواء',
      created_at: expect.any(String),
    });

    const bare = await addItem(mech.auth, order.id, { item: 'فحص' });
    expect(bare.description).toBeNull();
  });

  it('validates the item', async () => {
    const res = await api().post(items(order.id)).set(mech.auth).send({ item: 'x', description: 'd'.repeat(501) });
    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => [e.field, e.code])).toEqual([
      ['item', 'TOO_SHORT'],
      ['description', 'TOO_LONG'],
    ]);
    expect((await api().post(items(order.id)).set(mech.auth).send({ item: 'i'.repeat(201) })).status).toBe(400);
  });

  it("forbids another mechanic's order, 404 for a missing order", async () => {
    expect((await api().post(items(order.id)).set(other.auth).send({ item: 'بند' })).status).toBe(403);
    const missing = await api().post(items(999999)).set(mech.auth).send({ item: 'بند' });
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe('REPAIR_NOT_FOUND');
  });

  it('a closed order takes no new items from the mechanic, but the admin may add', async () => {
    await addItem(mech.auth, order.id);
    await complete();
    const res = await api().post(items(order.id)).set(mech.auth).send({ item: 'بند متأخر' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('REPAIR_CLOSED');
    expect((await api().post(items(order.id)).set(admin.auth).send({ item: 'بند من المدير' })).status).toBe(201);
  });

  it('requires a token once (no double authentication)', async () => {
    const res = await api().post(items(order.id)).send({ item: 'بند' });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });
});

describe('PATCH /repairs/:id/items/:itemId', () => {
  it('updates the title and clears the description', async () => {
    const item = await addItem(mech.auth, order.id, { item: 'قديم', description: 'وصف' });
    const res = await api()
      .patch(`${items(order.id)}/${item.id}`)
      .set(mech.auth)
      .send({ item: 'جديد', description: null });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: item.id, item: 'جديد', description: null });
  });

  it('only finds items of that order', async () => {
    const item = await addItem(mech.auth, order.id);
    const another = await createOrder(mech.auth);
    const res = await api().patch(`${items(another.id)}/${item.id}`).set(mech.auth).send({ item: 'نقل' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ITEM_NOT_FOUND');
  });

  it('validates ids and body', async () => {
    const item = await addItem(mech.auth, order.id);
    expect((await api().patch(`${items(order.id)}/abc`).set(mech.auth).send({ item: 'x1' })).body.code).toBe('INVALID_ID');
    expect((await api().patch(`${items(order.id)}/${item.id}`).set(mech.auth).send({})).body.code).toBe('NO_FIELDS');
  });

  it('is blocked for the mechanic on a closed order', async () => {
    const item = await addItem(mech.auth, order.id);
    await complete();
    const res = await api().patch(`${items(order.id)}/${item.id}`).set(mech.auth).send({ item: 'تعديل' });
    expect(res.body.code).toBe('REPAIR_CLOSED');
    expect((await api().patch(`${items(order.id)}/${item.id}`).set(admin.auth).send({ item: 'تعديل' })).status).toBe(200);
  });
});

describe('DELETE /repairs/:id/items/:itemId', () => {
  it('deletes an item', async () => {
    const item = await addItem(mech.auth, order.id);
    const res = await api().delete(`${items(order.id)}/${item.id}`).set(mech.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ id: item.id, repair_order_id: order.id, deleted: true });
    expect((await api().delete(`${items(order.id)}/${item.id}`).set(mech.auth)).body.code).toBe('ITEM_NOT_FOUND');
  });

  it('a completed order keeps at least one item (rule 1)', async () => {
    const first = await addItem(mech.auth, order.id);
    const second = await addItem(mech.auth, order.id, { item: 'بند ثان' });
    await complete();

    expect((await api().delete(`${items(order.id)}/${second.id}`).set(admin.auth)).status).toBe(200);
    const last = await api().delete(`${items(order.id)}/${first.id}`).set(admin.auth);
    expect(last.status).toBe(409);
    expect(last.body.code).toBe('REPAIR_LAST_ITEM');
  });

  it('is blocked for the mechanic on a closed order', async () => {
    const item = await addItem(mech.auth, order.id);
    await addItem(mech.auth, order.id);
    await complete();
    expect((await api().delete(`${items(order.id)}/${item.id}`).set(mech.auth)).body.code).toBe('REPAIR_CLOSED');
  });

  it("forbids another mechanic's order", async () => {
    const item = await addItem(mech.auth, order.id);
    expect((await api().delete(`${items(order.id)}/${item.id}`).set(other.auth)).status).toBe(403);
  });
});
