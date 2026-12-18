import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/database.js';

export { pool };

export const api = () => request(app);

/** يفرّغ الجداول: أوامر الإصلاح وبنودها أولاً، لأنها مرتبطة بالمستخدمين بمفتاح أجنبي */
export async function resetUsers() {
  await pool.query('DELETE FROM repair_items');
  await pool.query('DELETE FROM repair_orders');
  await pool.query('DELETE FROM users');
}

/** يضيف مستخدماً مباشرة في القاعدة (بتكلفة تشفير منخفضة لسرعة الاختبار فقط) */
export async function createUser({
  name = 'مستخدم اختبار',
  username,
  password = 'secret123',
  role = 'mechanic',
  isActive = true,
}) {
  const hash = await bcrypt.hash(password, 4);
  const [result] = await pool.execute(
    'INSERT INTO users (name, username, password, role, is_active) VALUES (?, ?, ?, ?, ?)',
    [name, username, hash, role, isActive]
  );
  return { id: result.insertId, name, username, password, role };
}

export const login = (username, password) =>
  api().post('/api/v1/auth/login').send({ username, password });

export async function tokenFor(user) {
  const res = await login(user.username, user.password);
  if (res.status !== 200) {
    throw new Error(`login failed for ${user.username}: ${res.status} ${res.body.message}`);
  }
  return res.body.data.token;
}

export const bearer = token => ({ Authorization: `Bearer ${token}` });
