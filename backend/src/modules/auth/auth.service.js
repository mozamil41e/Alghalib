import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../../config/database.js';
import ApiError from '../../utils/ApiError.js';

const SALT_ROUNDS = 12;

/**
 * إنشاء JWT
 */
const signToken = user => {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * إزالة الباسورد من بيانات المستخدم قبل الإرجاع
 */
const sanitizeUser = user => {
  const { password, ...safeUser } = user;
  return safeUser;
};

/**
 * تسجيل الدخول
 */
export const login = async ({ username, password }) => {
  const [rows] = await pool.execute(
    'SELECT id, name, username, password, role, is_active FROM users WHERE username = ? LIMIT 1',
    [username]
  );

  const user = rows[0];

  if (!user) {
    throw ApiError.unauthorized('اسم المستخدم أو كلمة المرور غير صحيحة');
  }

  if (!user.is_active) {
    throw ApiError.forbidden('هذا الحساب معطّل. تواصل مع المدير');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw ApiError.unauthorized('اسم المستخدم أو كلمة المرور غير صحيحة');
  }

  const token = signToken(user);

  return { token, user: sanitizeUser(user) };
};

/**
 * إنشاء مستخدم جديد
 */
export const register = async ({ name, username, password, role }) => {
  // التحقق من التكرار
  const [existing] = await pool.execute(
    'SELECT id FROM users WHERE username = ? LIMIT 1',
    [username]
  );

  if (existing.length > 0) {
    throw ApiError.conflict('اسم المستخدم مستخدم بالفعل');
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const [result] = await pool.execute(
    'INSERT INTO users (name, username, password, role) VALUES (?, ?, ?, ?)',
    [name, username, hashedPassword, role || 'mechanic']
  );

  const [rows] = await pool.execute(
    'SELECT id, name, username, role, is_active, created_at FROM users WHERE id = ?',
    [result.insertId]
  );

  return rows[0];
};

/**
 * جلب بيانات المستخدم الحالي
 */
export const getMe = async userId => {
  const [rows] = await pool.execute(
    'SELECT id, name, username, role, is_active, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  if (!rows[0]) {
    throw ApiError.notFound('المستخدم غير موجود');
  }

  if (!rows[0].is_active) {
    throw ApiError.forbidden('هذا الحساب معطّل');
  }

  return rows[0];
};
