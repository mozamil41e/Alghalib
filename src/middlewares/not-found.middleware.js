import ApiError from '../utils/ApiError.js';

/**
 * يشتغل لما مفيش route يطابق الطلب
 * لازم يكون بعد كل الـ routes وقبل errorHandler
 */
export const notFound = (req, res, next) => {
  next(ApiError.notFound(`المسار غير موجود: ${req.method} ${req.originalUrl}`));
};
