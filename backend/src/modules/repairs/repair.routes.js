import { Router } from 'express';
import * as repairController from './repair.controller.js';
import repairItemRoutes from './repair-item.routes.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { restrictTo } from '../../middlewares/role.middleware.js';
import {
  validateIdParam,
  validateCreateRepair,
  validateUpdateRepair,
} from './repair.validation.js';

const router = Router();

// كل مسارات repairs محمية (أي مستخدم مسجل)
router.use(authenticate);

// ===== Repair Items (nested routes) =====
// لازم يكون قبل باقي routes عشان ميتعارضش
router.use('/:id/items', repairItemRoutes);

// ===== Repairs =====

// GET /api/repairs
router.get('/', repairController.getAllRepairs);

// GET /api/repairs/:id
router.get('/:id', validateIdParam, repairController.getRepairById);

// POST /api/repairs
router.post('/', validateCreateRepair, repairController.createRepair);

// PATCH /api/repairs/:id
router.patch(
  '/:id',
  validateIdParam,
  validateUpdateRepair,
  repairController.updateRepair
);

// PATCH /api/repairs/:id/complete
router.patch('/:id/complete', validateIdParam, repairController.completeRepair);

// DELETE /api/repairs/:id — admin فقط
router.delete(
  '/:id',
  restrictTo('admin'),
  validateIdParam,
  repairController.deleteRepair
);

export default router;
