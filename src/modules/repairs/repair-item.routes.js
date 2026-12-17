// src/modules/repairs/repair-item.routes.js
import { Router } from 'express';
import * as repairItemController from './repair-item.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validateIdParam } from './repair.validation.js'; // ← استيراد
import {
  validateItemIdParam,
  validateCreateItem,
  validateUpdateItem,
} from './repair-item.validation.js';

const router = Router({ mergeParams: true });

router.use(authenticate);
router.use(validateIdParam); // ← التحقق من :id (repairId)

router.post('/', validateCreateItem, repairItemController.createItem);
router.patch(
  '/:itemId',
  validateItemIdParam,
  validateUpdateItem,
  repairItemController.updateItem
);
router.delete('/:itemId', validateItemIdParam, repairItemController.deleteItem);

export default router;
