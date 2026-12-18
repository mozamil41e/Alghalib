import ApiError from '../utils/ApiError.js';
import { fieldMessage, t } from '../i18n/messages.js';

const DB_UNAVAILABLE = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'ENOTFOUND',
  'PROTOCOL_CONNECTION_LOST',
  'ER_CON_COUNT_ERROR',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
]);

/** يحوّل أخطاء body-parser وsendFile وMySQL المعروفة إلى ApiError، أو null */
function toApiError(err, req) {
  if (err instanceof ApiError) return err;

  // أخطاء express.json (body-parser)
  if (err.type === 'entity.parse.failed') return new ApiError(400, 'INVALID_JSON');
  if (err.type === 'entity.too.large') return new ApiError(413, 'PAYLOAD_TOO_LARGE');
  // ملف غير موجود (sendFile / download)
  if (err.status === 404 || err.code === 'ENOENT') return notFoundError(req);
  if (err.expose && err.status >= 400 && err.status < 500) return new ApiError(err.status, 'BAD_REQUEST');

  // أخطاء MySQL / MariaDB
  switch (err.code) {
    case 'ER_DUP_ENTRY':
      return new ApiError(409, 'DUPLICATE_VALUE');
    case 'ER_DATA_TOO_LONG':
      return new ApiError(400, 'VALUE_TOO_LONG');
    case 'ER_NO_REFERENCED_ROW_2':
      return new ApiError(400, 'INVALID_REFERENCE');
    case 'ER_ROW_IS_REFERENCED_2':
      return new ApiError(409, 'IN_USE');
  }
  if (DB_UNAVAILABLE.has(err.code)) return new ApiError(503, 'SERVICE_UNAVAILABLE');
  return null;
}

// Express يعرف وسيط الأخطاء من عدد معاملاته الأربعة، فـ _next يبقى وإن لم يُستعمل
export function errorHandler(err, req, res, _next) {
  let error = toApiError(err, req);
  if (!error || error.statusCode >= 500) {
    console.error('💥 Error:', err);
  }
  error ??= new ApiError(500, 'INTERNAL_ERROR');

  const lang = req.lang;
  const body = {
    success: false,
    status: error.status,
    code: error.code,
    message: t(lang, error.code, error.params),
  };
  if (error.errors) {
    body.errors = error.errors.map(e => ({ field: e.field, code: e.code, message: fieldMessage(lang, e) }));
  }
  if (process.env.NODE_ENV === 'development' && error.statusCode >= 500) {
    body.stack = err.stack;
  }

  res.status(error.statusCode).json(body);
}

const notFoundError = req =>
  ApiError.notFound('ROUTE_NOT_FOUND', { method: req.method, path: req.originalUrl.split('?')[0] });

export function notFound(req, res, next) {
  next(notFoundError(req));
}
