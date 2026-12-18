import { Router } from 'express';
import * as userController from './user.controller.js';
import { authenticate, restrictTo } from '../../middlewares/auth.middleware.js';
import { validateIds } from '../../utils/validate.js';
import { validateUpdateUser } from './user.validation.js';

const router = Router();

// إدارة المستخدمين للمدير فقط. الإنشاء: POST /auth/register
router.use(authenticate, restrictTo('admin'));

router.get('/', userController.listUsers);
router.get('/:id', validateIds('id'), userController.getUser);
router.patch('/:id', validateIds('id'), validateUpdateUser, userController.updateUser);
router.delete('/:id', validateIds('id'), userController.deactivateUser);

export default router;
