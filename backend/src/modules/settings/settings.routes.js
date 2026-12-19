import { Router } from 'express';
import { authenticate, restrictTo } from '../../middlewares/auth.middleware.js';
import { sendSuccess } from '../../utils/response.js';
import { validateBody } from '../../utils/validate.js';
import { readSettings, updateSettings } from './settings.service.js';

// بيانات الورشة (صف واحد id = 1): تظهر في رأس التقرير. القراءة لأي مستخدم مسجّل، والتعديل للمدير
const router = Router();

const validateSettings = validateBody(
  {
    name: { type: 'string', required: true, min: 2, max: 100 },
    address: { type: 'string', max: 200, nullable: true },
    phone: { type: 'string', max: 30, nullable: true, pattern: /^[0-9+\-\s()]+$/ },
  },
  { partial: true, atLeastOne: true }
);

router.use(authenticate);

router.get('/', async (req, res) => {
  sendSuccess(res, 'settings.get', await readSettings());
});

router.patch('/', restrictTo('admin'), validateSettings, async (req, res) => {
  sendSuccess(res, 'settings.update', await updateSettings(req.body));
});

export default router;
