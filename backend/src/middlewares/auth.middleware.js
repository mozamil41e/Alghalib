import jwt from 'jsonwebtoken';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pool from '../config/database.js';

/**
 * التحقق من الـ JWT وإرفاق بيانات المستخدم بالطلب
 */
export const authenticate = asyncHandler(async (req, res, next) => {
  // 1. استخراج الـ token من الهيدر
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    throw ApiError.unauthorized('يجب تسجيل الدخول للوصول لهذا المورد');
  }

  // 2. فك الـ token والتحقق من صحته
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw ApiError.unauthorized(
        'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجدداً'
      );
    }
    throw ApiError.unauthorized('رمز الدخول غير صالح');
  }

  // 3. التأكد إن المستخدم لسه موجود ونشط (الـ token ممكن يكون قديم)
  const [rows] = await pool.query(
    'SELECT id, name, username, role, is_active FROM users WHERE id = ? LIMIT 1',
    [decoded.id]
  );

  const user = rows[0];

  if (!user) {
    throw ApiError.unauthorized('المستخدم المرتبط بهذا الرمز لم يعد موجوداً');
  }

  if (!user.is_active) {
    throw ApiError.forbidden('هذا الحساب معطّل');
  }

  // 4. إرفاق بيانات المستخدم بالطلب
  req.user = user;
  next();
});
