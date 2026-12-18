import bcrypt from 'bcryptjs';
import pool from '../../config/database.js';
import ApiError from '../../utils/ApiError.js';

const SALT_ROUNDS = 12;

/**
 * جلب جميع المستخدمين (بدون password)
 */
export const getAllUsers = async () => {
  const [rows] = await pool.execute(
    'SELECT id, name, username, role, is_active, created_at, updated_at FROM users ORDER BY created_at DESC'
  );
  return rows;
};

/**
 * جلب مستخدم واحد بالـ id (بدون password)
 */
export const getUserById = async id => {
  const [rows] = await pool.execute(
    'SELECT id, name, username, role, is_active, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
    [id]
  );

  if (!rows[0]) {
    throw ApiError.notFound('المستخدم غير موجود');
  }

  return rows[0];
};

/**
 * تعديل مستخدم (تعديل ديناميكي — كل الحقول اختيارية)
 */
export const updateUser = async (id, data, currentUserId) => {
  // 1. جلب المستخدم الحالي
  const [rows] = await pool.execute(
    'SELECT id, name, username, role, is_active FROM users WHERE id = ? LIMIT 1',
    [id]
  );

  const user = rows[0];
  if (!user) {
    throw ApiError.notFound('المستخدم غير موجود');
  }

  // 2. منع admin من تعطيل نفسه
  if (data.is_active === false && id === currentUserId) {
    throw ApiError.badRequest('لا يمكنك تعطيل حسابك الخاص');
  }

  // 3. حماية آخر admin — لو هنغيّر role أو نعطّل
  const willLoseAdmin =
    user.role === 'admin' &&
    ((data.role !== undefined && data.role !== 'admin') ||
      data.is_active === false);

  if (willLoseAdmin) {
    const [adminCount] = await pool.execute(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND is_active = TRUE AND id != ?",
      [id]
    );

    if (adminCount[0].count === 0) {
      throw ApiError.badRequest('لا يمكن تعديل أو تعطيل آخر admin في النظام');
    }
  }

  // 4. بناء الحقول اللي هتتعدّل (dynamic)
  const fields = [];
  const values = [];

  if (data.name !== undefined) {
    fields.push('name = ?');
    values.push(data.name);
  }

  if (data.role !== undefined) {
    fields.push('role = ?');
    values.push(data.role);
  }

  if (data.is_active !== undefined) {
    fields.push('is_active = ?');
    values.push(data.is_active);
  }

  if (data.password !== undefined) {
    const hashed = await bcrypt.hash(data.password, SALT_ROUNDS);
    fields.push('password = ?');
    values.push(hashed);
  }

  if (fields.length === 0) {
    throw ApiError.badRequest('لا توجد بيانات للتعديل');
  }

  // 5. تنفيذ التحديث
  values.push(id);
  await pool.execute(
    `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
    values
  );

  // 6. إرجاع المستخدم المحدّث
  return await getUserById(id);
};

/**
 * تعطيل مستخدم (soft delete)
 */
export const deactivateUser = async (id, currentUserId) => {
  // 1. جلب المستخدم
  const [rows] = await pool.execute(
    'SELECT id, role, is_active FROM users WHERE id = ? LIMIT 1',
    [id]
  );

  const user = rows[0];
  if (!user) {
    throw ApiError.notFound('المستخدم غير موجود');
  }

  // 2. منع admin من تعطيل نفسه
  if (id === currentUserId) {
    throw ApiError.badRequest('لا يمكنك تعطيل حسابك الخاص');
  }

  // 3. حماية آخر admin
  if (user.role === 'admin' && user.is_active) {
    const [adminCount] = await pool.execute(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND is_active = TRUE AND id != ?",
      [id]
    );

    if (adminCount[0].count === 0) {
      throw ApiError.badRequest('لا يمكن تعطيل آخر admin في النظام');
    }
  }

  // 4. تعطيل
  await pool.execute('UPDATE users SET is_active = FALSE WHERE id = ?', [id]);

  return await getUserById(id);
};
