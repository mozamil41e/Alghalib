import { Router } from 'express';
import * as c from './repair.controller.js';
import { authenticate, restrictTo } from '../../middlewares/auth.middleware.js';
import { validateIds } from '../../utils/validate.js';
import {
  validateCreateItem,
  validateCreateRepair,
  validateListQuery,
  validateUpdateItem,
  validateUpdateRepair,
} from './repair.validation.js';

const router = Router();

// التحقق من التوكن مرة واحدة لكل مسارات الطلبات والبنود
router.use(authenticate);

router.get('/', validateListQuery, c.listRepairs);
router.get('/stats', c.getStats);
router.post('/', validateCreateRepair, c.createRepair);
router.get('/:id', validateIds('id'), c.getRepair);
router.patch('/:id', validateIds('id'), validateUpdateRepair, c.updateRepair);
router.patch('/:id/complete', validateIds('id'), c.completeRepair);
router.delete('/:id', restrictTo('admin'), validateIds('id'), c.deleteRepair);

// البنود
router.post('/:id/items', validateIds('id'), validateCreateItem, c.addItem);
router.patch('/:id/items/:itemId', validateIds('id', 'itemId'), validateUpdateItem, c.updateItem);
router.delete('/:id/items/:itemId', validateIds('id', 'itemId'), c.deleteItem);

export default router;
