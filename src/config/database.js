import mysql from 'mysql2/promise';
import { isTest } from './env.js';

// حارس: الاختبارات تمسح الجداول، فلا تعمل إلا على قاعدة اسمها ينتهي بـ _test
if (isTest && !process.env.DB_NAME?.endsWith('_test')) {
  throw new Error(`Refusing to run tests on "${process.env.DB_NAME}": use a *_test database`);
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  maxAllowedPacket: 64 * 1024 * 1024, // 64 MB
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: 'Z',
});

export default pool;
