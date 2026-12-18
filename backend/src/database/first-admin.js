import bcrypt from 'bcryptjs';

export const SALT_ROUNDS = 12;

/**
 * ينشئ أول مدير من ADMIN_NAME وADMIN_USERNAME وADMIN_PASSWORD إن كان جدول users فارغاً.
 * لا يفعل شيئاً إن وُجد مستخدم، أو لم تُعرَّف المتغيرات.
 * @returns {Promise<'created'|'exists'|'skipped'>}
 */
export async function ensureFirstAdmin(conn, env = process.env, logger = console) {
  const [[{ count }]] = await conn.execute('SELECT COUNT(*) AS count FROM users');
  if (Number(count) > 0) {
    if (env.ADMIN_PASSWORD) {
      logger.warn?.('⚠️  Users exist: remove ADMIN_PASSWORD from the environment, it is no longer used.');
    }
    return 'exists';
  }

  const name = env.ADMIN_NAME?.trim();
  const username = env.ADMIN_USERNAME?.trim();
  const password = env.ADMIN_PASSWORD;

  if (!name || !username || !password) {
    logger.warn?.(
      '⚠️  No users yet. Set ADMIN_NAME, ADMIN_USERNAME and ADMIN_PASSWORD, or run "npm run create-admin -w backend".'
    );
    return 'skipped';
  }

  const problems = adminProblems({ name, username, password });
  if (problems.length > 0) {
    throw new Error(`First admin not created: ${problems.join('; ')}`);
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  await conn.execute("INSERT INTO users (name, username, password, role) VALUES (?, ?, ?, 'admin')", [
    name,
    username,
    hash,
  ]);
  logger.info?.(`✅ First admin "${username}" created. Remove ADMIN_PASSWORD from the environment now.`);
  return 'created';
}

/** نفس حدود التحقق في الـ API */
export function adminProblems({ name, username, password }) {
  const problems = [];
  if (name.length < 3 || name.length > 100) problems.push('ADMIN_NAME must be 3-100 characters');
  if (!/^[A-Za-z0-9._-]{3,50}$/.test(username)) {
    problems.push('ADMIN_USERNAME must be 3-50 characters: English letters, digits, . _ -');
  }
  if (password.length < 6 || password.length > 72) problems.push('ADMIN_PASSWORD must be 6-72 characters');
  return problems;
}
