import { Router } from 'express';
import * as authController from './auth.controller.js';
import { authenticate, restrictTo } from '../../middlewares/auth.middleware.js';
import { validateChangePassword, validateLogin } from './auth.validation.js';
import { validateCreateUser } from '../users/user.validation.js';

const router = Router();

// حدود محاولات الدخول وتغيير كلمة المرور في app.js
router.post('/login', validateLogin, authController.login);
router.post('/register', authenticate, restrictTo('admin'), validateCreateUser, authController.register);
router.get('/me', authenticate, authController.getMe);
router.patch('/me/password', authenticate, validateChangePassword, authController.changePassword);

export default router;
