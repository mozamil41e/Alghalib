import { Router } from 'express';
import * as userController from './user.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { restrictTo } from '../../middlewares/role.middleware.js';
import { validateIdParam, validateUpdateUser } from './user.validation.js';

const router = Router();

// كل مسارات users محمية + admin فقط
router.use(authenticate, restrictTo('admin'));

// GET /api/users
router.get('/', userController.getAllUsers);

// GET /api/users/:id
router.get('/:id', validateIdParam, userController.getUserById);

// PATCH /api/users/:id
router.patch(
  '/:id',
  validateIdParam,
  validateUpdateUser,
  userController.updateUser
);

// DELETE /api/users/:id
router.delete('/:id', validateIdParam, userController.deactivateUser);

export default router;
