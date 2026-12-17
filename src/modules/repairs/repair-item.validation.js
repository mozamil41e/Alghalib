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
 * التحقق من itemId في الـ params
 */
export const validateItemIdParam = (req, res, next) => {
  const itemId = Number(req.params.itemId);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return next(ApiError.badRequest('معرّف البند غير صالح'));
  }
  req.params.itemId = itemId;
  next();
};

/**
 * التحقق من بيانات إضافة بند
 */
export const validateCreateItem = (req, res, next) => {
  const { item, unit_price } = req.body;
  const errors = [];

  if (!item || typeof item !== 'string' || item.trim().length < 3) {
    errors.push({
      field: 'item',
      message: 'اسم البند مطلوب (3 أحرف على الأقل)',
    });
  }

  if (unit_price === undefined || unit_price === null) {
    errors.push({ field: 'unit_price', message: 'السعر مطلوب' });
  } else if (!Number.isInteger(unit_price) || unit_price < 0) {
    errors.push({
      field: 'unit_price',
      message: 'السعر يجب أن يكون رقماً صحيحاً موجباً (بالهلالات)',
    });
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('بيانات غير صحيحة', errors));
  }

  req.body.item = item.trim();
  next();
};

/**
 * التحقق من بيانات تعديل بند (كل الحقول اختيارية)
 */
export const validateUpdateItem = (req, res, next) => {
  const { item, unit_price } = req.body;
  const errors = [];

  if (item === undefined && unit_price === undefined) {
    return next(ApiError.badRequest('لا توجد بيانات للتعديل'));
  }

  if (
    item !== undefined &&
    (typeof item !== 'string' || item.trim().length < 3)
  ) {
    errors.push({
      field: 'item',
      message: 'اسم البند يجب أن يكون 3 أحرف على الأقل',
    });
  }

  if (unit_price !== undefined) {
    if (!Number.isInteger(unit_price) || unit_price < 0) {
      errors.push({
        field: 'unit_price',
        message: 'السعر يجب أن يكون رقماً صحيحاً موجباً (بالهلالات)',
      });
    }
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('بيانات غير صحيحة', errors));
  }

  if (item !== undefined) req.body.item = item.trim();
  next();
};
