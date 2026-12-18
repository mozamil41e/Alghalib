import pool from '../../config/database.js';
import ApiError from '../../utils/ApiError.js';
import { withTransaction } from '../../utils/transaction.js';
import { publicUser } from '../../middlewares/auth.middleware.js';
import { hashPassword } from '../auth/auth.service.js';

const USER_COLUMNS = 'id, name, username, role, is_active, created_at, updated_at';

export async function listUsers() {
  const [rows] = await pool.execute(`SELECT ${USER_COLUMNS} FROM users ORDER BY role, name, id`);
  return rows.map(publicUser);
}

export async function getUser(id) {
  const [rows] = await pool.execute(`SELECT ${USER_COLUMNS} FROM users WHERE id = ? LIMIT 1`, [id]);
  if (!rows[0]) throw ApiError.notFound('USER_NOT_FOUND');
  return publicUser(rows[0]);
}

/**
 * تعديل مستخدم. في معاملة: صفوف المدراء تُقفل أولاً (بترتيب id، فلا deadlock) ثم المستهدف،
 * فلا يزيل طلبان متزامنان آخر مدير نشط.
 */
export async function updateUser(id, data, actor) {
  if (id === actor.id) {
    if (data.is_active === false) throw ApiError.conflict('SELF_DEACTIVATE');
    if (data.role !== undefined && data.role !== actor.role) throw ApiError.conflict('SELF_ROLE_CHANGE');
  }

  const passwordHash = data.password !== undefined ? await hashPassword(data.password) : undefined;

  try {
    await withTransaction(async conn => {
      const target = await lockTarget(conn, id);
      const losesAdmin =
        target.role === 'admin' &&
        target.is_active &&
        ((data.role !== undefined && data.role !== 'admin') || data.is_active === false);
      if (losesAdmin) await assertAnotherActiveAdmin(conn, id);

      const sets = [];
      const values = [];
      for (const column of ['name', 'username', 'role', 'is_active']) {
        if (data[column] !== undefined) {
          sets.push(`${column} = ?`);
          values.push(data[column]);
        }
      }
      if (passwordHash) {
        sets.push('password = ?');
        values.push(passwordHash);
      }
      // كلمة مرور جديدة أو تعطيل: كل التوكنات القديمة تسقط
      if (passwordHash || (data.is_active === false && target.is_active)) {
        sets.push('token_version = token_version + 1');
      }

      if (sets.length > 0) {
        await conn.execute(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...values, id]);
      }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw ApiError.conflict('USERNAME_TAKEN');
    throw err;
  }

  return getUser(id);
}

/** تعطيل (لا حذف: الطلبات تبقى مرتبطة بمنشئها) */
export function deactivateUser(id, actor) {
  return updateUser(id, { is_active: false }, actor);
}

async function lockTarget(conn, id) {
  // المدراء أولاً بترتيب ثابت، ثم المستهدف: كل المعاملات تقفل بالترتيب نفسه
  await conn.execute("SELECT id FROM users WHERE role = 'admin' ORDER BY id FOR UPDATE");
  const [rows] = await conn.execute('SELECT id, role, is_active FROM users WHERE id = ? FOR UPDATE', [id]);
  if (!rows[0]) throw ApiError.notFound('USER_NOT_FOUND');
  return { ...rows[0], is_active: Boolean(rows[0].is_active) };
}

async function assertAnotherActiveAdmin(conn, exceptId) {
  const [[{ count }]] = await conn.execute(
    "SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND is_active = 1 AND id <> ?",
    [exceptId]
  );
  if (Number(count) === 0) throw ApiError.conflict('LAST_ADMIN');
}
