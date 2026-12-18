import * as repairItemService from './repair-item.service.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../../utils/response.js';

/**
 * POST /api/repairs/:id/items
 */
export const createItem = asyncHandler(async (req, res) => {
  const item = await repairItemService.createItem(
    req.params.id,
    req.body,
    req.user
  );

  return sendCreated(res, item, 'تم إضافة البند بنجاح');
});

/**
 * PATCH /api/repairs/:id/items/:itemId
 */
export const updateItem = asyncHandler(async (req, res) => {
  const item = await repairItemService.updateItem(
    req.params.id,
    req.params.itemId,
    req.body,
    req.user
  );

  return sendSuccess(res, item, 'تم تحديث البند بنجاح');
});

/**
 * DELETE /api/repairs/:id/items/:itemId
 */
export const deleteItem = asyncHandler(async (req, res) => {
  const result = await repairItemService.deleteItem(
    req.params.id,
    req.params.itemId,
    req.user
  );

  return sendSuccess(res, result, 'تم حذف البند بنجاح');
});
