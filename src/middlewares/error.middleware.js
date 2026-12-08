import ApiError from '../utils/ApiError.js';

/**
 * تحويل أخطاء MySQL الشائعة إلى ApiError
 */
const handleDatabaseError = err => {
  // تكرار قيمة UNIQUE
  if (err.code === 'ER_DUP_ENTRY') {
    return ApiError.conflict('القيمة مستخدمة بالفعل');
  }

  // انتهاك Foreign Key
  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return ApiError.badRequest('لا يمكن حذف هذا العنصر لارتباطه ببيانات أخرى');
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return ApiError.badRequest('العنصر المرتبط غير موجود');
  }

  // انتهاك CHECK constraint
  if (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return ApiError.badRequest('القيمة غير مسموح بها');
  }

  return null;
};

/**
 * Error Handler مركزي
 */
export const errorHandler = (err, req, res, next) => {
  let error = err;

  // 1. لو الخطأ من MySQL، حوّله لـ ApiError
  if (!(error instanceof ApiError) && error.code) {
    const dbError = handleDatabaseError(error);
    if (dbError) error = dbError;
  }

  // 2. لو لسه مش ApiError، حوّله لـ 500
  if (!(error instanceof ApiError)) {
    console.error('💥 UNHANDLED ERROR:', err);
    error = ApiError.internal();
  }

  // 3. إرسال الرد
  const response = {
    success: false,
    status: error.status,
    message: error.message,
  };

  if (error.errors) {
    response.errors = error.errors;
  }

  // 4. stack trace في التطوير فقط
  if (process.env.NODE_ENV === 'development') {
    response.stack = error.stack;
  }

  res.status(error.statusCode).json(response);
};
