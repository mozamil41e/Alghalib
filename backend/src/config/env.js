import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// قيم .env تغلب أي متغير معرّف مسبقاً على الجهاز: هذا الجهاز يعرّف DB_* لمشروع آخر،
// وبدون override يحتفظ dotenv بها ويتصل المشروع بقاعدة غير قاعدته.
// الاختبارات تقرأ .env.test (قاعدة alghalib_test) حتى لا تلمس بيانات التطوير أبداً.
// على السيرفر وفي CI لا يوجد أي من الملفين (مستثنيان في .gitignore)، فتبقى المتغيرات المعرّفة هناك كما هي.
export const isTest = Boolean(process.env.VITEST) || process.env.NODE_ENV === 'test';

// المسار من مجلد backend/ نفسه، لا من مجلد التشغيل: npm start في جذر المستودع يشغّل الخادم من مكان آخر
export const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

dotenv.config({
  path: path.join(backendRoot, isTest ? '.env.test' : '.env'),
  override: true,
  quiet: true,
});

export const isProduction = process.env.NODE_ENV === 'production';

const REQUIRED = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
const MIN_SECRET_LENGTH = 32;

/**
 * يفحص متغيرات التشغيل ويرجع قائمة بالمشاكل (فارغة إن كانت سليمة).
 * لا يطبع أي قيمة: الأسرار لا تظهر في السجلات.
 */
export function validateEnv(env = process.env) {
  const problems = REQUIRED.filter(key => !env[key]?.trim()).map(key => `${key} is missing`);

  if (env.JWT_SECRET && env.JWT_SECRET.length < MIN_SECRET_LENGTH) {
    problems.push(`JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
  }
  if (env.TRUST_PROXY !== undefined && env.TRUST_PROXY !== '' && !/^\d+$/.test(env.TRUST_PROXY)) {
    problems.push('TRUST_PROXY must be a whole number (count of proxies in front of the app)');
  }
  if (env.PORT !== undefined && env.PORT !== '' && !/^\d+$/.test(env.PORT)) {
    problems.push('PORT must be a number');
  }
  return problems;
}

/** أصول الويب المسموح لها بـ CORS. محلياً واجهة Vite على 5173؛ في الإنتاج الواجهة من الأصل نفسه */
export function corsOrigins(env = process.env) {
  if (env.CORS_ORIGINS !== undefined) {
    return env.CORS_ORIGINS.split(',')
      .map(o => o.trim())
      .filter(Boolean);
  }
  return env.NODE_ENV === 'production' ? [] : ['http://localhost:5173', 'http://127.0.0.1:5173'];
}
