import { validateEnv } from './config/env.js';
import app from './app.js';
import pool from './config/database.js';
import { migrate } from './database/migrate.js';
import { ensureFirstAdmin } from './database/first-admin.js';

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  const problems = validateEnv();
  if (problems.length > 0) {
    console.error(`❌ Environment problems:\n - ${problems.join('\n - ')}`);
    process.exit(1);
  }

  // الترحيلات وأول مدير قبل استقبال أي طلب: فشلها يوقف الخادم بدل العمل على مخطط ناقص
  const conn = await pool.getConnection();
  try {
    await migrate(conn);
    await ensureFirstAdmin(conn);
  } finally {
    conn.release();
  }
  console.log('✅ Database ready');

  const server = app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
  });

  const shutdown = signal => {
    console.log(`\n⚠️  ${signal} received, shutting down...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch(async err => {
  console.error('❌ Server failed to start:', err.message);
  await pool.end().catch(() => {});
  process.exit(1);
});
