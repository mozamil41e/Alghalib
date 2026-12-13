import * as authService from './auth.service.js';
import asyncHandler from '../../utils/asyncHandler.js';

/**
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);

  res.status(200).json({
    success: true,
    message: 'تم تسجيل الدخول بنجاح',
    data: result,
  });
});

/**
 * POST /api/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);

  res.status(201).json({
    success: true,
    message: 'تم إنشاء المستخدم بنجاح',
    data: user,
  });
});

/**
 * GET /api/auth/me
 */
export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);

  res.status(200).json({
    success: true,
    message: 'تم جلب بيانات المستخدم الحالي بنجاح',
    data: user,
  });
});
