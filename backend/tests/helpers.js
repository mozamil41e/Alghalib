import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/database.js';
import { clearSettingsCache } from '../src/modules/settings/settings.service.js';

export { pool };

export const api = () => request(app);

/** يفرّغ بيانات الاختبار: البنود والطلبات أولاً (مرتبطة بالمستخدمين)، والتسلسل، ويعيد إعدادات الورشة */
export async function resetDb() {
  await pool.query('DELETE FROM repair_items');
  await pool.query('DELETE FROM repair_orders');
  await pool.query('DELETE FROM repair_number_sequences');
  await pool.query('DELETE FROM users');
  await pool.query("UPDATE workshop_settings SET name = 'الغالب', address = NULL, phone = NULL WHERE id = 1");
  clearSettingsCache(); // التعديل المباشر لا يمر بالخادم
}

let counter = 0;

/** يضيف مستخدماً مباشرة في القاعدة (بتكلفة تشفير منخفضة لسرعة الاختبار فقط) */
export async function createUser({
  name = 'مستخدم اختبار',
  username = `user${++counter}`,
  password = 'secret123',
  role = 'mechanic',
  isActive = true,
} = {}) {
  const hash = await bcrypt.hash(password, 4);
  const [result] = await pool.execute(
    'INSERT INTO users (name, username, password, role, is_active) VALUES (?, ?, ?, ?, ?)',
    [name, username, hash, role, isActive]
  );
  return { id: result.insertId, name, username, password, role };
}

export const login = (username, password) => api().post('/api/v1/auth/login').send({ username, password });

export async function tokenFor(user) {
  const res = await login(user.username, user.password);
  if (res.status !== 200) {
    throw new Error(`login failed for ${user.username}: ${res.status} ${res.body.code}`);
  }
  return res.body.data.token;
}

export const bearer = token => ({ Authorization: `Bearer ${token}` });

/** مستخدم مع توكنه */
export async function signedIn(options) {
  const user = await createUser(options);
  const token = await tokenFor(user);
  return { ...user, token, auth: bearer(token) };
}

export const validOrder = (overrides = {}) => ({
  name_car: 'تويوتا كامري 2020',
  number_car: 'أ ب ج 1234',
  owner: 'محمد أحمد',
  whatsapp_number: '0551234567',
  description: 'صوت في المحرك',
  ...overrides,
});

/** ينشئ طلباً عبر الـ API ويرجع بياناته */
export async function createOrder(auth, overrides) {
  const res = await api().post('/api/v1/repairs').set(auth).send(validOrder(overrides));
  if (res.status !== 201) throw new Error(`create order failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.data;
}

export async function addItem(auth, orderId, body = { item: 'تغيير زيت المحرك' }) {
  const res = await api().post(`/api/v1/repairs/${orderId}/items`).set(auth).send(body);
  if (res.status !== 201) throw new Error(`add item failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.data;
}
