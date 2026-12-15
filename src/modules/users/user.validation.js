import ApiError from '../../utils/ApiError.js';

const ALLOWED_ROLES = ['admin', 'mechanic', 'receptionist'];

/**
 * التحقق من صحة ID في الـ params
 */
export const validateIdParam = (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return next(ApiError.badRequest('معرّف المستخدم غير صالح'));
  }

  req.params.id = id;
  next();
};

/**
 * التحقق من بيانات تعديل المستخدم (كل الحقول اختيارية)
 */
export const validateUpdateUser = (req, res, next) => {
  const { name, password, role, is_active } = req.body;
  const errors = [];

  // لازم يوجد حقل واحد على الأقل للتعديل
  if (
    name === undefined &&
    password === undefined &&
    role === undefined &&
    is_active === undefined
  ) {
    return next(ApiError.badRequest('لا توجد بيانات للتعديل'));
  }

  // name (اختياري)
  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 3) {
      errors.push({
        field: 'name',
        message: 'الاسم يجب أن يكون 3 أحرف على الأقل',
      });
    }
  }

  // password (اختياري)
  if (password !== undefined) {
    if (typeof password !== 'string' || password.length < 6) {
      errors.push({
        field: 'password',
        message: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
      });
    }
  }

  // role (اختياري)
  if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
    errors.push({
      field: 'role',
      message: `الدور يجب أن يكون: ${ALLOWED_ROLES.join(' | ')}`,
    });
  }

  // is_active (اختياري) — لازم boolean
  if (is_active !== undefined && typeof is_active !== 'boolean') {
    errors.push({
      field: 'is_active',
      message: 'is_active يجب أن يكون true أو false',
    });
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('بيانات غير صحيحة', errors));
  }

  // تنظيف
  if (name !== undefined) req.body.name = name.trim();

  next();
};
