import { Router } from 'express';
import * as authController from './auth.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { restrictTo } from '../../middlewares/role.middleware.js';
import { validateLogin, validateRegister } from './auth.validation.js';

const router = Router();

// POST /api/auth/login — عام (مش محمي)
router.post('/login', validateLogin, authController.login);

// POST /api/auth/register — محمي (admin فقط)
router.post(
  '/register',
  authenticate,
  restrictTo('admin'),
  validateRegister,
  authController.register
);

// GET /api/auth/me — محمي (أي مستخدم مسجل)
router.get('/me', authenticate, authController.getMe);

export default router;
