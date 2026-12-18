import * as authService from './auth.service.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../../utils/response.js';

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  return sendSuccess(res, result, 'تم تسجيل الدخول بنجاح');
});

export const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);
  return sendCreated(res, user, 'تم إنشاء المستخدم بنجاح');
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  return sendSuccess(res, user, 'تم جلب بيانات المستخدم بنجاح');
});
