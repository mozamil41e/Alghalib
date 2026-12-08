class ApiError extends Error {
  constructor(statusCode, message, errors = null) {
    super(message);

    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.errors = errors;

    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message, errors = null) {
    return new ApiError(400, message, errors);
  }

  static unauthorized(message = 'غير مصرح لك بالدخول') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'ليس لديك صلاحية لهذا الإجراء') {
    return new ApiError(403, message);
  }

  static notFound(message = 'المورد غير موجود') {
    return new ApiError(404, message);
  }

  static conflict(message) {
    return new ApiError(409, message);
  }

  static internal(message = 'حدث خطأ في السيرفر') {
    return new ApiError(500, message);
  }
}

export default ApiError;
