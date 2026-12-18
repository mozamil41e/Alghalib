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
