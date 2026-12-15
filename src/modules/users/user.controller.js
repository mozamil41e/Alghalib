import * as userService from './user.service.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

/**
 * GET /api/users
 */
export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await userService.getAllUsers();

  return sendSuccess(res, users, 'تم جلب المستخدمين بنجاح', {
    count: users.length,
  });
});

/**
 * GET /api/users/:id
 */
export const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);

  return sendSuccess(res, user, 'تم جلب بيانات المستخدم بنجاح');
});

/**
 * PATCH /api/users/:id
 */
export const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(
    req.params.id,
    req.body,
    req.user.id
  );

  return sendSuccess(res, user, 'تم تحديث المستخدم بنجاح');
});

/**
 * DELETE /api/users/:id
 */
export const deactivateUser = asyncHandler(async (req, res) => {
  const user = await userService.deactivateUser(req.params.id, req.user.id);

  return sendSuccess(res, user, 'تم تعطيل المستخدم بنجاح');
});
