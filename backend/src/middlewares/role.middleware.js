import ApiError from '../utils/ApiError.js';

/**
 * تقييد الوصول لأدوار معينة
 * @param  {...string} allowedRoles - الأدوار المسموح لها
 */
export const restrictTo = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('يجب تسجيل الدخول أولاً'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden('ليس لديك صلاحية للقيام بهذا الإجراء'));
    }

    next();
  };
};
