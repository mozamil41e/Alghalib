import pool from '../../config/database.js';
import ApiError from '../../utils/ApiError.js';
import { withTransaction } from '../../utils/transaction.js';
import { escapeLike } from '../../utils/validate.js';

const CLOSED = ['completed', 'cancelled'];
const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000; // السعودية بلا توقيت صيفي

const ORDER_COLUMNS = `
  r.id, r.repair_number, r.name_car, r.number_car, r.owner, r.whatsapp_number,
  r.description, r.status, r.created_by, cu.name AS created_by_name,
  r.closed_by, xu.name AS closed_by_name,
  (SELECT COUNT(*) FROM repair_items i WHERE i.repair_order_id = r.id) AS items_count,
  r.created_at, r.updated_at`;
const ORDER_JOINS = `
  JOIN users cu ON cu.id = r.created_by
  LEFT JOIN users xu ON xu.id = r.closed_by`;
const ORDER_SELECT = `SELECT ${ORDER_COLUMNS} FROM repair_orders r ${ORDER_JOINS}`;
const NEWEST_FIRST = 'ORDER BY r.created_at DESC, r.id DESC';

const isAdmin = user => user.role === 'admin';
const isClosed = order => CLOSED.includes(order.status);

/** شروط الرؤية والبحث: الميكانيكي يرى طلباته فقط */
function scope(user, { status, q } = {}) {
  const where = [];
  const params = [];
  if (!isAdmin(user)) {
    where.push('r.created_by = ?');
    params.push(user.id);
  }
  if (status) {
    where.push('r.status = ?');
    params.push(status);
  }
  if (q) {
    const like = `%${escapeLike(q)}%`;
    where.push('(r.repair_number LIKE ? OR r.name_car LIKE ? OR r.number_car LIKE ? OR r.owner LIKE ? OR r.whatsapp_number LIKE ?)');
    params.push(like, like, like, like, like);
  }
  return { sql: where.length ? ` WHERE ${where.join(' AND ')}` : '', params };
}

export async function listRepairs(user, filters) {
  const { page, limit } = filters;
  const { sql, params } = scope(user, filters);

  // LIMIT/OFFSET أعداد صحيحة تحقق منها المدقق، تُكتب في النص لأن بعض إصدارات MySQL ترفضها كمعاملات execute
  const offset = (page - 1) * limit;
  // أرقام الصفحة أولاً من الفهرس وحده، ثم تفاصيلها: الصفحات البعيدة لا تقرأ كل الصفوف قبلها
  // (الصفحة 4,000 من 50,000 طلب: 134 ← 13 مللي ثانية). والعدد والصفحة معاً، لا واحداً بعد الآخر.
  const [[[{ total }]], [rows]] = await Promise.all([
    pool.execute(`SELECT COUNT(*) AS total FROM repair_orders r${sql}`, params),
    pool.execute(
      `SELECT ${ORDER_COLUMNS}
       FROM (SELECT r.id FROM repair_orders r${sql} ${NEWEST_FIRST} LIMIT ${limit} OFFSET ${offset}) page
       JOIN repair_orders r ON r.id = page.id ${ORDER_JOINS}
       ${NEWEST_FIRST}`,
      params
    ),
  ]);

  return {
    repairs: rows.map(toOrder),
    meta: { count: rows.length, total: Number(total), page, limit, pages: Math.ceil(Number(total) / limit) },
  };
}

export async function getStats(user) {
  const { sql, params } = scope(user);
  // GROUP BY على فهرس الحالة أسرع من خمسة SUM على كل صف (50,000 طلب: 28 ← 15 مللي ثانية)
  const [rows] = await pool.execute(`SELECT r.status, COUNT(*) AS n FROM repair_orders r${sql} GROUP BY r.status`, params);
  const stats = { total: 0, pending: 0, in_progress: 0, completed: 0, cancelled: 0 };
  for (const { status, n } of rows) {
    stats[status] = Number(n);
    stats.total += Number(n);
  }
  return stats;
}

export async function getRepair(id, user) {
  const [rows] = await pool.execute(`${ORDER_SELECT} WHERE r.id = ? LIMIT 1`, [id]);
  const order = rows[0];
  if (!order) throw ApiError.notFound('REPAIR_NOT_FOUND');
  if (!isAdmin(user) && order.created_by !== user.id) throw ApiError.forbidden('FORBIDDEN');

  const [items] = await pool.execute(
    'SELECT id, repair_order_id, item, description, created_at FROM repair_items WHERE repair_order_id = ? ORDER BY id',
    [id]
  );
  return { ...toOrder(order), items };
}

/** ينشئ الطلب ورقمه وبنوده في معاملة واحدة */
export async function createRepair(data, user) {
  const id = await withTransaction(async conn => {
    const repairNumber = await nextRepairNumber(conn);
    const [result] = await conn.execute(
      `INSERT INTO repair_orders (repair_number, name_car, number_car, owner, whatsapp_number, description, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [repairNumber, data.name_car, data.number_car, data.owner, data.whatsapp_number, data.description ?? null, user.id]
    );
    for (const item of data.items ?? []) {
      await conn.execute('INSERT INTO repair_items (repair_order_id, item, description) VALUES (?, ?, ?)', [
        result.insertId,
        item.item,
        item.description ?? null,
      ]);
    }
    return result.insertId;
  });
  return getRepair(id, user);
}

/**
 * الرقم WS-YYYY-NNNNN من جدول التسلسل، على اتصال المعاملة نفسه:
 * LAST_INSERT_ID(expr) يخص الاتصال، والصف مقفل حتى نهاية المعاملة، فلا يتكرر رقم.
 */
async function nextRepairNumber(conn) {
  const year = new Date(Date.now() + RIYADH_OFFSET_MS).getUTCFullYear();
  await conn.execute(
    `INSERT INTO repair_number_sequences (period_year, last_number) VALUES (?, LAST_INSERT_ID(1))
     ON DUPLICATE KEY UPDATE last_number = LAST_INSERT_ID(last_number + 1)`,
    [year]
  );
  const [[{ n }]] = await conn.execute('SELECT LAST_INSERT_ID() AS n');
  return `WS-${year}-${String(n).padStart(5, '0')}`;
}

/**
 * يقفل الطلب ويطبّق صلاحيات الكتابة:
 * غير موجود 404، طلب غيره للميكانيكي 403، ومغلق للميكانيكي 409 (المغلق نهائي له).
 */
export async function lockOrderForWrite(conn, id, user, { allowClosedForOwner = false } = {}) {
  const [rows] = await conn.execute('SELECT id, status, created_by FROM repair_orders WHERE id = ? FOR UPDATE', [id]);
  const order = rows[0];
  if (!order) throw ApiError.notFound('REPAIR_NOT_FOUND');
  if (!isAdmin(user)) {
    if (order.created_by !== user.id) throw ApiError.forbidden('FORBIDDEN');
    if (isClosed(order) && !allowClosedForOwner) throw ApiError.conflict('REPAIR_CLOSED');
  }
  return order;
}

/** القاعدة 1: الإكمال يحتاج بنداً واحداً على الأقل. دالة واحدة لمساري الإكمال والتعديل */
async function assertCanComplete(conn, order) {
  if (order.status === 'completed') throw ApiError.conflict('REPAIR_ALREADY_COMPLETED');
  if (order.status === 'cancelled') throw ApiError.conflict('REPAIR_CANCELLED');
  const [[{ count }]] = await conn.execute('SELECT COUNT(*) AS count FROM repair_items WHERE repair_order_id = ?', [
    order.id,
  ]);
  if (Number(count) === 0) throw ApiError.conflict('REPAIR_NO_ITEMS');
}

export async function updateRepair(id, data, user) {
  await withTransaction(async conn => {
    const order = await lockOrderForWrite(conn, id, user);

    const sets = [];
    const values = [];
    for (const column of ['name_car', 'number_car', 'owner', 'whatsapp_number', 'description']) {
      if (data[column] !== undefined) {
        sets.push(`${column} = ?`);
        values.push(data[column]);
      }
    }

    if (data.status !== undefined && data.status !== order.status) {
      if (data.status === 'completed') await assertCanComplete(conn, order);
      sets.push('status = ?');
      values.push(data.status);
      // الإغلاق يسجّل من أغلق، وإعادة الفتح (للمدير) تمسحه
      sets.push('closed_by = ?');
      values.push(CLOSED.includes(data.status) ? user.id : null);
    }

    if (sets.length > 0) {
      await conn.execute(`UPDATE repair_orders SET ${sets.join(', ')} WHERE id = ?`, [...values, id]);
    }
  });
  return getRepair(id, user);
}

export async function completeRepair(id, user) {
  await withTransaction(async conn => {
    // الميكانيكي على طلبه المغلق يأخذ رسالة الحالة الدقيقة (مكتمل بالفعل / ملغى)
    const order = await lockOrderForWrite(conn, id, user, { allowClosedForOwner: true });
    await assertCanComplete(conn, order);
    await conn.execute("UPDATE repair_orders SET status = 'completed', closed_by = ? WHERE id = ?", [user.id, id]);
  });
  return getRepair(id, user);
}

export async function deleteRepair(id) {
  // البنود تُحذف معه (ON DELETE CASCADE)
  const [result] = await pool.execute('DELETE FROM repair_orders WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw ApiError.notFound('REPAIR_NOT_FOUND');
  return { id, deleted: true };
}

function toOrder(row) {
  return { ...row, items_count: Number(row.items_count) };
}
