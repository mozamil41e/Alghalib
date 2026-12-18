import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import userRoutes from '../modules/users/user.routes.js';
import repairRoutes from '../modules/repairs/repair.routes.js';
import settingsRoutes from '../modules/settings/settings.routes.js';
import healthRoutes from '../modules/health/health.routes.js';
import docsRoutes from '../modules/docs/docs.routes.js';

// كل المسارات تحت /api/v1
const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/repairs', repairRoutes);
router.use('/settings', settingsRoutes);
router.use('/docs', docsRoutes);

export default router;
