import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// يبني جداول قاعدة الاختبار من جديد قبل كل تشغيل، من src/database/schema.sql نفسه.
export default async function setup() {
  // محلياً من .env.test؛ في CI لا يوجد الملف فتُستعمل متغيرات الـ workflow
  dotenv.config({ path: path.join(backendRoot, '.env.test'), override: true, quiet: true });
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;

  if (!DB_NAME?.endsWith('_test')) {
    throw new Error(`Refusing to reset "${DB_NAME}": tests need a *_test database`);
  }

  // schema.sql يكتب alghalib_db صراحة (CREATE DATABASE ثم USE): نحذفهما لتُبنى الجداول في قاعدة الاختبار
  const schema = fs
    .readFileSync(path.join(backendRoot, 'src/database/schema.sql'), 'utf8')
    .replace(/CREATE DATABASE[\s\S]*?;/i, '')
    .replace(/USE\s+\w+\s*;/i, '');

  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT) || 3306,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  });

  try {
    await conn.query(
      'SET FOREIGN_KEY_CHECKS = 0; DROP TABLE IF EXISTS repair_items, repair_orders, users; SET FOREIGN_KEY_CHECKS = 1;'
    );
    await conn.query(schema);
  } finally {
    await conn.end();
  }
}
