/**
 * خطأ تشغيلي برمز ثابت. الرسالة تُترجم في وسيط الأخطاء حسب لغة الطلب.
 * @example throw new ApiError(409, 'REPAIR_NO_ITEMS')
 * @example throw ApiError.validation([{ field: 'name', code: 'REQUIRED' }])
 */
export default class ApiError extends Error {
  constructor(statusCode, code, { params = {}, errors = null } = {}) {
    super(code);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.status = statusCode < 500 ? 'fail' : 'error';
    this.code = code;
    this.params = params;
    this.errors = errors;
  }

  /** errors: [{ field, code, params? }] */
  static validation(errors) {
    return new ApiError(400, 'VALIDATION_ERROR', { errors });
  }

  static badRequest(code = 'BAD_REQUEST', params) {
    return new ApiError(400, code, { params });
  }

  static unauthorized(code = 'UNAUTHORIZED') {
    return new ApiError(401, code);
  }

  static forbidden(code = 'FORBIDDEN') {
    return new ApiError(403, code);
  }

  static notFound(code, params) {
    return new ApiError(404, code, { params });
  }

  static conflict(code) {
    return new ApiError(409, code);
  }
}
