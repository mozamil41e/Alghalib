import ApiError from '../../utils/ApiError.js';
import { withTransaction } from '../../utils/transaction.js';
import { lockOrderForWrite } from './repair.service.js';

const ITEM_COLUMNS = 'id, repair_order_id, item, description, created_at';

// كل تعديل على البنود يقفل الطلب أولاً: لا يتسابق مع الإكمال ولا مع حذف بند آخر

export function addItem(orderId, data, user) {
  return withTransaction(async conn => {
    await lockOrderForWrite(conn, orderId, user);
    const [result] = await conn.execute(
      'INSERT INTO repair_items (repair_order_id, item, description) VALUES (?, ?, ?)',
      [orderId, data.item, data.description ?? null]
    );
    await touchOrder(conn, orderId);
    return findItem(conn, orderId, result.insertId);
  });
}

export function updateItem(orderId, itemId, data, user) {
  return withTransaction(async conn => {
    await lockOrderForWrite(conn, orderId, user);
    await findItem(conn, orderId, itemId);

    const sets = [];
    const values = [];
    for (const column of ['item', 'description']) {
      if (data[column] !== undefined) {
        sets.push(`${column} = ?`);
        values.push(data[column]);
      }
    }
    await conn.execute(`UPDATE repair_items SET ${sets.join(', ')} WHERE id = ?`, [...values, itemId]);
    await touchOrder(conn, orderId);
    return findItem(conn, orderId, itemId);
  });
}

export function deleteItem(orderId, itemId, user) {
  return withTransaction(async conn => {
    const order = await lockOrderForWrite(conn, orderId, user);
    await findItem(conn, orderId, itemId);

    // الطلب المكتمل لا يبقى بلا بنود (القاعدة 1)؛ هذا للمدير، فالميكانيكي ممنوع من المغلق أصلاً
    if (order.status === 'completed') {
      const [[{ count }]] = await conn.execute('SELECT COUNT(*) AS count FROM repair_items WHERE repair_order_id = ?', [
        orderId,
      ]);
      if (Number(count) <= 1) throw ApiError.conflict('REPAIR_LAST_ITEM');
    }

    await conn.execute('DELETE FROM repair_items WHERE id = ?', [itemId]);
    await touchOrder(conn, orderId);
    return { id: itemId, repair_order_id: orderId, deleted: true };
  });
}

async function findItem(conn, orderId, itemId) {
  const [rows] = await conn.execute(`SELECT ${ITEM_COLUMNS} FROM repair_items WHERE id = ? AND repair_order_id = ?`, [
    itemId,
    orderId,
  ]);
  if (!rows[0]) throw ApiError.notFound('ITEM_NOT_FOUND');
  return rows[0];
}

/** آخر تعديل على الطلب يشمل بنوده */
function touchOrder(conn, orderId) {
  return conn.execute('UPDATE repair_orders SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [orderId]);
}
