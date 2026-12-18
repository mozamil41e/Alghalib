import * as repairService from './repair.service.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../../utils/response.js';

/**
 * GET /api/repairs
 */
export const getAllRepairs = asyncHandler(async (req, res) => {
  const repairs = await repairService.getAllRepairs(req.user);

  return sendSuccess(res, repairs, 'تم جلب طلبات الإصلاح بنجاح', {
    count: repairs.length,
  });
});

/**
 * GET /api/repairs/:id
 */
export const getRepairById = asyncHandler(async (req, res) => {
  const repair = await repairService.getRepairById(req.params.id, req.user);

  return sendSuccess(res, repair, 'تم جلب طلب الإصلاح بنجاح');
});

/**
 * POST /api/repairs
 */
export const createRepair = asyncHandler(async (req, res) => {
  const repair = await repairService.createRepair(req.body, req.user.id);

  return sendCreated(res, repair, 'تم إنشاء طلب الإصلاح بنجاح');
});

/**
 * PATCH /api/repairs/:id
 */
export const updateRepair = asyncHandler(async (req, res) => {
  const repair = await repairService.updateRepair(
    req.params.id,
    req.body,
    req.user
  );

  return sendSuccess(res, repair, 'تم تحديث طلب الإصلاح بنجاح');
});

/**
 * PATCH /api/repairs/:id/complete
 */
export const completeRepair = asyncHandler(async (req, res) => {
  const repair = await repairService.completeRepair(req.params.id, req.user);

  return sendSuccess(res, repair, 'تم إكمال طلب الإصلاح بنجاح');
});

/**
 * DELETE /api/repairs/:id
 */
export const deleteRepair = asyncHandler(async (req, res) => {
  const result = await repairService.deleteRepair(req.params.id);

  return sendSuccess(res, result, 'تم حذف طلب الإصلاح بنجاح');
});
