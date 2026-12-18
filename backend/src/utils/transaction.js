import pool from '../config/database.js';

const DEADLOCK = 'ER_LOCK_DEADLOCK';

/**
 * ينفّذ fn(conn) في معاملة على اتصال واحد. يعيد المحاولة عند deadlock (يحدث أحياناً
 * مع INSERT ... ON DUPLICATE KEY UPDATE المتزامن)، ويرجع ما ترجعه fn.
 */
export async function withTransaction(fn, { retries = 3 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback().catch(() => {});
      if (err.code === DEADLOCK && attempt < retries) continue;
      throw err;
    } finally {
      conn.release();
    }
  }
}
