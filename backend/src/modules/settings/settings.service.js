import pool from '../../config/database.js';

// بيانات الورشة صف واحد يقرؤه كل تقرير وكل تفاصيل طلب ونادراً ما يتغيّر: يُحفظ في ذاكرة الخادم.
// يُمسح عند التعديل من هذا الخادم، وهو عملية واحدة على Hostinger. ومن يعدّل الجدول مباشرة
// (phpMyAdmin أو الاختبارات) يعيد تشغيل التطبيق أو يستدعي clearSettingsCache.
let cached = null;

export async function readSettings() {
  if (!cached) {
    const [[row]] = await pool.execute('SELECT name, address, phone, updated_at FROM workshop_settings WHERE id = 1');
    cached = row;
  }
  return cached;
}

/** columns من المدقق فقط: name, address, phone */
export async function updateSettings(data) {
  const columns = Object.keys(data);
  await pool.execute(
    `UPDATE workshop_settings SET ${columns.map(c => `${c} = ?`).join(', ')} WHERE id = 1`,
    columns.map(c => data[c])
  );
  clearSettingsCache();
  return readSettings();
}

export function clearSettingsCache() {
  cached = null;
}
