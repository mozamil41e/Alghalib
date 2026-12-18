import jwt from 'jsonwebtoken';
import pool from '../config/database.js';
import ApiError from '../utils/ApiError.js';

export const JWT_ALGORITHM = 'HS256';

/** يحوّل صف المستخدم إلى الشكل العام (بلا كلمة المرور ولا token_version) */
export function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    role: row.role,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * يتحقق من توكن Bearer ويحمّل المستخدم من القاعدة في كل طلب،
 * فالتعطيل وتغيير الدور وتغيير كلمة المرور تسري فوراً.
 */
export async function authenticate(req, res, next) {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized('UNAUTHORIZED');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
  } catch (err) {
    throw ApiError.unauthorized(err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN');
  }

  const id = Number(payload.sub);
  if (!Number.isSafeInteger(id) || !Number.isInteger(payload.tv)) throw ApiError.unauthorized('INVALID_TOKEN');

  const [rows] = await pool.execute(
    `SELECT id, name, username, role, is_active, token_version, created_at, updated_at
     FROM users WHERE id = ? LIMIT 1`,
    [id]
  );
  const user = rows[0];

  if (!user) throw ApiError.unauthorized('INVALID_TOKEN');
  if (!user.is_active) throw ApiError.forbidden('ACCOUNT_DISABLED');
  if (user.token_version !== payload.tv) throw ApiError.unauthorized('SESSION_REVOKED');

  req.user = publicUser(user);
  next();
}

/** يقصر المسار على أدوار معيّنة، بعد authenticate */
export const restrictTo =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized('UNAUTHORIZED'));
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden('FORBIDDEN'));
    next();
  };
