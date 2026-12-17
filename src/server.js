import './config/env.js';
import app from './app.js';
import pool from './config/database.js';

const PORT = process.env.PORT || 3001;

// ===== اختبار اتصال DB قبل تشغيل السيرفر =====
async function testDatabaseConnection() {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log('✅ MySQL connection established');
  } catch (err) {
    console.error('❌ MySQL connection failed:', err.message);
    process.exit(1);
  }
}

// ===== تشغيل السيرفر =====
async function startServer() {
  await testDatabaseConnection();

  const server = app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  });

  // ===== Graceful Shutdown =====
  const shutdown = async signal => {
    console.log(`\n⚠️  ${signal} received. Shutting down gracefully...`);

    server.close(async () => {
      await pool.end();
      console.log('🔌 HTTP server closed, DB pool drained');
      process.exit(0);
    });

    // فرض الإغلاق لو علّق أكتر من 10 ثواني
    setTimeout(() => {
      console.error('❌ Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
