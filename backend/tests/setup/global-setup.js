import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * يفرّغ قاعدة الاختبار ويبنيها بمشغّل الترحيلات نفسه الذي يعمل عند تشغيل الخادم،
 * فالاختبارات ترى المخطط الحقيقي دائماً.
 */
export default async function setup() {
  // محلياً من .env.test؛ في CI لا يوجد الملف فتُستعمل متغيرات الـ workflow
  dotenv.config({ path: path.join(backendRoot, '.env.test'), override: true, quiet: true });
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;

  if (!DB_NAME?.endsWith('_test')) {
    throw new Error(`Refusing to reset "${DB_NAME}": tests need a *_test database`);
  }

  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT) || 3306,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    allowPublicKeyRetrieval: true,
    charset: 'utf8mb4',
    timezone: 'Z',
  });

  try {
    const [tables] = await conn.query(
      'SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()'
    );
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const { name } of tables) await conn.query(`DROP TABLE \`${name}\``);
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    const { migrate } = await import('../../src/database/migrate.js');
    await migrate(conn, { logger: {} });
  } finally {
    await conn.end();
  }
}
