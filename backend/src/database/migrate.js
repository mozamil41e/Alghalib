import { migrations as defaultMigrations } from './migrations/index.js';

const LOCK_NAME = 'alghalib_migrations';
const LOCK_TIMEOUT_SECONDS = 60;

/**
 * يطبّق الترحيلات غير المسجّلة في schema_migrations، بالترتيب، تحت قفل قاعدة البيانات
 * (حتى لا يطبّقها خادمان في وقت واحد). يأخذ اتصالاً واحداً لأن القفل وLAST_INSERT_ID مرتبطان بالاتصال.
 * يرمي خطأً إن فشل ترحيل، والخادم يتوقف بدل العمل على مخطط نصف مُعدَّل.
 * @returns {Promise<string[]>} أسماء الترحيلات التي طُبّقت الآن
 */
export async function migrate(conn, { migrations = defaultMigrations, logger = console } = {}) {
  const [[lock]] = await conn.query('SELECT GET_LOCK(?, ?) AS ok', [LOCK_NAME, LOCK_TIMEOUT_SECONDS]);
  if (lock.ok !== 1) {
    throw new Error(`Could not get the migration lock "${LOCK_NAME}" within ${LOCK_TIMEOUT_SECONDS}s`);
  }

  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name VARCHAR(100) NOT NULL,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const [rows] = await conn.query('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map(r => r.name));
    const done = [];

    for (const migration of migrations) {
      if (applied.has(migration.name)) continue;
      logger.info?.(`⏳ Applying migration ${migration.name}`);
      await migration.up(conn);
      await conn.execute('INSERT INTO schema_migrations (name) VALUES (?)', [migration.name]);
      done.push(migration.name);
    }

    if (done.length > 0) logger.info?.(`✅ Migrations applied: ${done.join(', ')}`);
    return done;
  } finally {
    await conn.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
  }
}
