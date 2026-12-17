import pool from '../../config/database.js';
import ApiError from '../../utils/ApiError.js';

/**
 * توليد repair_number فريد
 * الصيغة: REP-{year}-{أعلى رقم في السنة + 1}
 * من أعلى رقم لا من عدد الطلبات: بعد حذف طلب قديم يقل العدد، فيتكرر رقم موجود ويُرفض كل طلب جديد.
 */
const generateRepairNumber = async () => {
  const year = new Date().getFullYear();

  const [rows] = await pool.execute(
    "SELECT MAX(CAST(SUBSTRING_INDEX(repair_number, '-', -1) AS UNSIGNED)) AS last FROM repair_orders WHERE repair_number LIKE ?",
    [`REP-${year}-%`]
  );

  const nextNumber = (rows[0].last ?? 0) + 1;
  return `REP-${year}-${String(nextNumber).padStart(4, '0')}`;
};

/**
 * جلب جميع الطلبات (admin: الكل، mechanic: طلباته فقط)
 */
export const getAllRepairs = async user => {
  let query = `
    SELECT id, repair_number, name_car, number_car, owner, whatsapp_number,
           description, status, total_cost, created_by, closed_by,
           created_at, updated_at
    FROM repair_orders
  `;
  const params = [];

  if (user.role !== 'admin') {
    query += ' WHERE created_by = ?';
    params.push(user.id);
  }

  query += ' ORDER BY created_at DESC';

  const [rows] = await pool.execute(query, params);
  return rows;
};

/**
 * جلب طلب واحد بالـ id (مع حماية mechanic)
 */
export const getRepairById = async (id, user) => {
  const [rows] = await pool.execute(
    `SELECT id, repair_number, name_car, number_car, owner, whatsapp_number,
            description, status, total_cost, created_by, closed_by,
            created_at, updated_at
     FROM repair_orders
     WHERE id = ? LIMIT 1`,
    [id]
  );

  const repair = rows[0];
  if (!repair) {
    throw ApiError.notFound('طلب الإصلاح غير موجود');
  }

  // mechanic: يشوف طلباته فقط
  if (user.role !== 'admin' && repair.created_by !== user.id) {
    throw ApiError.forbidden('ليس لديك صلاحية للوصول إلى هذا الطلب');
  }

  return repair;
};

/**
 * إنشاء طلب إصلاح جديد
 */
export const createRepair = async (data, userId) => {
  const { name_car, number_car, owner, whatsapp_number, description } = data;

  const repairNumber = await generateRepairNumber();

  const [result] = await pool.execute(
    `INSERT INTO repair_orders
     (repair_number, name_car, number_car, owner, whatsapp_number, description, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      repairNumber,
      name_car,
      number_car,
      owner,
      whatsapp_number,
      description || null,
      userId,
    ]
  );

  return await getRepairById(result.insertId, { role: 'admin' });
};

/**
 * تعديل طلب إصلاح (تعديل ديناميكي)
 */
export const updateRepair = async (id, data, user) => {
  // 1. جلب الطلب + التحقق من الصلاحية
  const [rows] = await pool.execute(
    'SELECT id, status, created_by FROM repair_orders WHERE id = ? LIMIT 1',
    [id]
  );

  const repair = rows[0];
  if (!repair) {
    throw ApiError.notFound('طلب الإصلاح غير موجود');
  }

  // mechanic: يعدّل طلباته فقط
  if (user.role !== 'admin' && repair.created_by !== user.id) {
    throw ApiError.forbidden('ليس لديك صلاحية لتعديل هذا الطلب');
  }

  // 2. بناء الحقول اللي هتتعدّل
  const fields = [];
  const values = [];

  if (data.name_car !== undefined) {
    fields.push('name_car = ?');
    values.push(data.name_car);
  }
  if (data.number_car !== undefined) {
    fields.push('number_car = ?');
    values.push(data.number_car);
  }
  if (data.owner !== undefined) {
    fields.push('owner = ?');
    values.push(data.owner);
  }
  if (data.whatsapp_number !== undefined) {
    fields.push('whatsapp_number = ?');
    values.push(data.whatsapp_number);
  }
  if (data.description !== undefined) {
    fields.push('description = ?');
    values.push(data.description);
  }
  if (data.status !== undefined) {
    fields.push('status = ?');
    values.push(data.status);

    // لو completed أو cancelled → سجّل closed_by
    if (data.status === 'completed' || data.status === 'cancelled') {
      fields.push('closed_by = ?');
      values.push(user.id);
    }
  }

  if (fields.length === 0) {
    throw ApiError.badRequest('لا توجد بيانات للتعديل');
  }

  // 3. تنفيذ التحديث
  values.push(id);
  await pool.execute(
    `UPDATE repair_orders SET ${fields.join(', ')} WHERE id = ?`,
    values
  );

  return await getRepairById(id, user);
};

/**
 * إكمال طلب إصلاح
 */
export const completeRepair = async (id, user) => {
  // 1. جلب الطلب + التحقق من الصلاحية
  const [rows] = await pool.execute(
    'SELECT id, status, created_by FROM repair_orders WHERE id = ? LIMIT 1',
    [id]
  );

  const repair = rows[0];
  if (!repair) {
    throw ApiError.notFound('طلب الإصلاح غير موجود');
  }

  // mechanic: يكمل طلباته فقط
  if (user.role !== 'admin' && repair.created_by !== user.id) {
    throw ApiError.forbidden('ليس لديك صلاحية لإكمال هذا الطلب');
  }

  // 2. التحقق من الحالة
  if (repair.status === 'completed') {
    throw ApiError.badRequest('الطلب مكتمل بالفعل');
  }
  if (repair.status === 'cancelled') {
    throw ApiError.badRequest('لا يمكن إكمال طلب ملغي');
  }

  // 3. التحقق من وجود بند واحد على الأقل
  const [items] = await pool.execute(
    'SELECT COUNT(*) AS count FROM repair_items WHERE repair_order_id = ?',
    [id]
  );

  if (items[0].count === 0) {
    throw ApiError.badRequest('لا يمكن إكمال طلب بدون بنود إصلاح');
  }

  // 4. إكمال الطلب
  await pool.execute(
    'UPDATE repair_orders SET status = ?, closed_by = ? WHERE id = ?',
    ['completed', user.id, id]
  );

  return await getRepairById(id, user);
};

/**
 * حذف طلب إصلاح (admin فقط)
 */
export const deleteRepair = async id => {
  const [rows] = await pool.execute(
    'SELECT id FROM repair_orders WHERE id = ? LIMIT 1',
    [id]
  );

  if (!rows[0]) {
    throw ApiError.notFound('طلب الإصلاح غير موجود');
  }

  // ON DELETE CASCADE هيحذف repair_items تلقائياً
  await pool.execute('DELETE FROM repair_orders WHERE id = ?', [id]);

  return { id, deleted: true };
};
