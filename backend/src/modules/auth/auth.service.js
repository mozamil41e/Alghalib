import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../../config/database.js';
import ApiError from '../../utils/ApiError.js';
import { withTransaction } from '../../utils/transaction.js';
import { JWT_ALGORITHM, publicUser } from '../../middlewares/auth.middleware.js';
import { SALT_ROUNDS } from '../../database/first-admin.js';

// هاش لكلمة عشوائية بنفس التكلفة: يُقارن به حين لا يوجد المستخدم، فيتساوى زمن الرد
const DUMMY_HASH = '$2b$12$vC3Vfcl9ZppI530FMrzrRuOKQ3ri8bI9fz5Iyr5KeI7xKVub/IuBS';

export function signToken(user) {
  return jwt.sign({ tv: user.token_version }, process.env.JWT_SECRET, {
    algorithm: JWT_ALGORITHM,
    subject: String(user.id),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export const hashPassword = password => bcrypt.hash(password, SALT_ROUNDS);

/**
 * كلمة المرور تُفحص أولاً، ثم حالة الحساب: الحساب المعطّل لا يُكشف لمن لا يعرف كلمة مروره.
 */
export async function login({ username, password }) {
  const [rows] = await pool.execute(
    `SELECT id, name, username, password, role, is_active, token_version, created_at, updated_at
     FROM users WHERE username = ? LIMIT 1`,
    [username]
  );
  const user = rows[0];
  const ok = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);

  if (!user || !ok) throw ApiError.unauthorized('INVALID_CREDENTIALS');
  if (!user.is_active) throw ApiError.forbidden('ACCOUNT_DISABLED');

  return { token: signToken(user), user: publicUser(user) };
}

export async function register({ name, username, password, role }) {
  const hash = await hashPassword(password);
  try {
    const [result] = await pool.execute(
      'INSERT INTO users (name, username, password, role) VALUES (?, ?, ?, ?)',
      [name, username, hash, role]
    );
    return getUserRow(result.insertId);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw ApiError.conflict('USERNAME_TAKEN');
    throw err;
  }
}

async function getUserRow(id) {
  const [rows] = await pool.execute(
    'SELECT id, name, username, role, is_active, created_at, updated_at FROM users WHERE id = ?',
    [id]
  );
  return publicUser(rows[0]);
}

/** يغيّر كلمة مرور المستخدم الحالي ويُسقط كل جلساته، ويرجع توكناً جديداً لهذا الجهاز */
export async function changePassword(userId, { current_password, new_password }) {
  const [rows] = await pool.execute('SELECT password FROM users WHERE id = ?', [userId]);
  const ok = rows[0] && (await bcrypt.compare(current_password, rows[0].password));
  if (!ok) throw ApiError.badRequest('WRONG_CURRENT_PASSWORD');

  const hash = await hashPassword(new_password);
  const tokenVersion = await withTransaction(async conn => {
    await conn.execute('UPDATE users SET password = ?, token_version = token_version + 1 WHERE id = ?', [
      hash,
      userId,
    ]);
    const [[row]] = await conn.execute('SELECT token_version FROM users WHERE id = ?', [userId]);
    return row.token_version;
  });

  return { token: signToken({ id: userId, token_version: tokenVersion }) };
}
