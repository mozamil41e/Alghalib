import pool from '../src/config/database.js';

try {
  const [rows] = await pool.query('SELECT 1 AS ok');
  console.log('✅ الاتصال ناجح:', rows);

  const [dbInfo] = await pool.query(
    'SELECT DATABASE() AS db, VERSION() AS version'
  );
  console.log('📦 متصل بقاعدة:', dbInfo[0].db);
  console.log('🔧 إصدار MySQL:', dbInfo[0].version);
} catch (err) {
  console.error('❌ فشل الاتصال:', err.message);
} finally {
  await pool.end();
  console.log('🔌 تم إغلاق الـ pool');
}
