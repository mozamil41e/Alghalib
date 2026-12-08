import ApiError from '../../utils/ApiError.js';

/**
 * التحقق من بيانات تسجيل الدخول
 */
export const validateLogin = (req, res, next) => {
  const { username, password } = req.body;
  const errors = [];

  if (!username || typeof username !== 'string' || username.trim().length < 3) {
    errors.push({
      field: 'username',
      message: 'اسم المستخدم مطلوب (3 أحرف على الأقل)',
    });
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push({
      field: 'password',
      message: 'كلمة المرور مطلوبة (6 أحرف على الأقل)',
    });
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('بيانات غير صحيحة', errors));
  }

  // تنظيف المدخلات
  req.body.username = username.trim();
  next();
};

/**
 * التحقق من بيانات إنشاء مستخدم جديد
 */
export const validateRegister = (req, res, next) => {
  const { name, username, password, role } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 3) {
    errors.push({ field: 'name', message: 'الاسم مطلوب (3 أحرف على الأقل)' });
  }

  if (!username || typeof username !== 'string' || username.trim().length < 3) {
    errors.push({
      field: 'username',
      message: 'اسم المستخدم مطلوب (3 أحرف على الأقل)',
    });
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push({
      field: 'password',
      message: 'كلمة المرور مطلوبة (6 أحرف على الأقل)',
    });
  }

  const allowedRoles = ['admin', 'mechanic', 'receptionist'];
  if (role && !allowedRoles.includes(role)) {
    errors.push({
      field: 'role',
      message: `الدور يجب أن يكون: ${allowedRoles.join(' | ')}`,
    });
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('بيانات غير صحيحة', errors));
  }

  req.body.name = name.trim();
  req.body.username = username.trim();
  next();
};
