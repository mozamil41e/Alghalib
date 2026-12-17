import pool from '../../config/database.js';
import ApiError from '../../utils/ApiError.js';

/**
 * التحقق من أن الطلب موجود + المستخدم عنده صلاحية
 * @returns {object} repair — بيانات الطلب (id, created_by, status)
 */
const checkRepairAccess = async (repairId, user) => {
  const [rows] = await pool.execute(
    'SELECT id, created_by, status FROM repair_orders WHERE id = ? LIMIT 1',
    [repairId]
  );

  const repair = rows[0];
  if (!repair) {
    throw ApiError.notFound('طلب الإصلاح غير موجود');
  }

  // mechanic: طلباته فقط
  if (user.role !== 'admin' && repair.created_by !== user.id) {
    throw ApiError.forbidden('ليس لديك صلاحية للوصول إلى هذا الطلب');
  }

  return repair;
};

/**
 * التحقق من أن الطلب ليس مكتملاً أو ملغياً (إلا للـ admin)
 */
const checkRepairEditable = (repair, user) => {
  if (
    user.role !== 'admin' &&
    (repair.status === 'completed' || repair.status === 'cancelled')
  ) {
    throw ApiError.badRequest('لا يمكن تعديل بنود طلب مكتمل أو ملغي');
  }
};

/**
 * إضافة بند لطلب
 */
export const createItem = async (repairId, data, user) => {
  const repair = await checkRepairAccess(repairId, user);
  checkRepairEditable(repair, user);

  const { item, unit_price } = data;

  const [result] = await pool.execute(
    'INSERT INTO repair_items (repair_order_id, item, unit_price) VALUES (?, ?, ?)',
    [repairId, item, unit_price]
  );

  const [rows] = await pool.execute(
    'SELECT id, repair_order_id, item, unit_price, created_at FROM repair_items WHERE id = ? LIMIT 1',
    [result.insertId]
  );

  return rows[0];
};

/**
 * تعديل بند
 */
export const updateItem = async (repairId, itemId, data, user) => {
  const repair = await checkRepairAccess(repairId, user);
  checkRepairEditable(repair, user);

  // التحقق من أن البند تابع للطلب
  const [items] = await pool.execute(
    'SELECT id FROM repair_items WHERE id = ? AND repair_order_id = ? LIMIT 1',
    [itemId, repairId]
  );

  if (!items[0]) {
    throw ApiError.notFound('البند غير موجود في هذا الطلب');
  }

  const fields = [];
  const values = [];

  if (data.item !== undefined) {
    fields.push('item = ?');
    values.push(data.item);
  }
  if (data.unit_price !== undefined) {
    fields.push('unit_price = ?');
    values.push(data.unit_price);
  }

  if (fields.length === 0) {
    throw ApiError.badRequest('لا توجد بيانات للتعديل');
  }

  values.push(itemId);
  await pool.execute(
    `UPDATE repair_items SET ${fields.join(', ')} WHERE id = ?`,
    values
  );

  const [rows] = await pool.execute(
    'SELECT id, repair_order_id, item, unit_price, created_at FROM repair_items WHERE id = ? LIMIT 1',
    [itemId]
  );

  return rows[0];
};

/**
 * حذف بند
 */
export const deleteItem = async (repairId, itemId, user) => {
  const repair = await checkRepairAccess(repairId, user);
  checkRepairEditable(repair, user);

  const [items] = await pool.execute(
    'SELECT id FROM repair_items WHERE id = ? AND repair_order_id = ? LIMIT 1',
    [itemId, repairId]
  );

  if (!items[0]) {
    throw ApiError.notFound('البند غير موجود في هذا الطلب');
  }

  await pool.execute('DELETE FROM repair_items WHERE id = ?', [itemId]);

  return { id: itemId, deleted: true };
};
