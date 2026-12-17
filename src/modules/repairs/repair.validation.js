import ApiError from '../../utils/ApiError.js';

/**
 * التحقق من صحة ID في الـ params
 */
export const validateIdParam = (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return next(ApiError.badRequest('معرّف الطلب غير صالح'));
  }

  req.params.id = id;
  next();
};

/**
 * التحقق من بيانات إنشاء طلب إصلاح
 */
export const validateCreateRepair = (req, res, next) => {
  const { name_car, number_car, owner, whatsapp_number, description } =
    req.body;
  const errors = [];

  if (!name_car || typeof name_car !== 'string' || name_car.trim().length < 2) {
    errors.push({
      field: 'name_car',
      message: 'اسم السيارة مطلوب (حرفين على الأقل)',
    });
  }

  if (
    !number_car ||
    typeof number_car !== 'string' ||
    number_car.trim().length < 2
  ) {
    errors.push({ field: 'number_car', message: 'رقم اللوحة مطلوب' });
  }

  if (!owner || typeof owner !== 'string' || owner.trim().length < 3) {
    errors.push({
      field: 'owner',
      message: 'اسم المالك مطلوب (3 أحرف على الأقل)',
    });
  }

  if (
    !whatsapp_number ||
    typeof whatsapp_number !== 'string' ||
    whatsapp_number.trim().length < 10
  ) {
    errors.push({
      field: 'whatsapp_number',
      message: 'رقم الواتساب مطلوب (10 أرقام على الأقل)',
    });
  }

  if (description !== undefined && typeof description !== 'string') {
    errors.push({ field: 'description', message: 'الوصف يجب أن يكون نصاً' });
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('بيانات غير صحيحة', errors));
  }

  // تنظيف
  req.body.name_car = name_car.trim();
  req.body.number_car = number_car.trim();
  req.body.owner = owner.trim();
  req.body.whatsapp_number = whatsapp_number.trim();
  if (description !== undefined) req.body.description = description.trim();

  next();
};

/**
 * التحقق من بيانات تعديل طلب إصلاح (كل الحقول اختيارية)
 */
export const validateUpdateRepair = (req, res, next) => {
  const { name_car, number_car, owner, whatsapp_number, description, status } =
    req.body;
  const errors = [];

  // لازم حقل واحد على الأقل
  if (
    name_car === undefined &&
    number_car === undefined &&
    owner === undefined &&
    whatsapp_number === undefined &&
    description === undefined &&
    status === undefined
  ) {
    return next(ApiError.badRequest('لا توجد بيانات للتعديل'));
  }

  if (
    name_car !== undefined &&
    (typeof name_car !== 'string' || name_car.trim().length < 2)
  ) {
    errors.push({
      field: 'name_car',
      message: 'اسم السيارة يجب أن يكون حرفين على الأقل',
    });
  }

  if (
    number_car !== undefined &&
    (typeof number_car !== 'string' || number_car.trim().length < 2)
  ) {
    errors.push({
      field: 'number_car',
      message: 'رقم اللوحة يجب أن يكون حرفين على الأقل',
    });
  }

  if (
    owner !== undefined &&
    (typeof owner !== 'string' || owner.trim().length < 3)
  ) {
    errors.push({
      field: 'owner',
      message: 'اسم المالك يجب أن يكون 3 أحرف على الأقل',
    });
  }

  if (
    whatsapp_number !== undefined &&
    (typeof whatsapp_number !== 'string' || whatsapp_number.trim().length < 10)
  ) {
    errors.push({
      field: 'whatsapp_number',
      message: 'رقم الواتساب يجب أن يكون 10 أرقام على الأقل',
    });
  }

  if (description !== undefined && typeof description !== 'string') {
    errors.push({ field: 'description', message: 'الوصف يجب أن يكون نصاً' });
  }

  const allowedStatuses = ['pending', 'in_progress', 'completed', 'cancelled'];
  if (status !== undefined && !allowedStatuses.includes(status)) {
    errors.push({
      field: 'status',
      message: `الحالة يجب أن تكون: ${allowedStatuses.join(' | ')}`,
    });
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('بيانات غير صحيحة', errors));
  }

  // تنظيف
  if (name_car !== undefined) req.body.name_car = name_car.trim();
  if (number_car !== undefined) req.body.number_car = number_car.trim();
  if (owner !== undefined) req.body.owner = owner.trim();
  if (whatsapp_number !== undefined)
    req.body.whatsapp_number = whatsapp_number.trim();
  if (description !== undefined) req.body.description = description.trim();

  next();
};
