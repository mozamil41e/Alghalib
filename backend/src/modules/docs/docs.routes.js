import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Router } from 'express';
import { backendRoot } from '../../config/env.js';
import { authenticate, restrictTo } from '../../middlewares/auth.middleware.js';
import { sendSuccess } from '../../utils/response.js';
import { buildReference } from './api-reference.js';
import { buildPostman } from './postman.js';

const { version } = JSON.parse(readFileSync(join(backendRoot, 'package.json'), 'utf8'));

// التوثيق للمدير فقط: صفحة /docs في الواجهة تقرأ هذا المسار بعد تسجيل الدخول
const router = Router();
router.use(authenticate, restrictTo('admin'));

const referenceFor = req => buildReference({ version, baseUrl: `${req.protocol}://${req.get('host')}/api/v1` });

router.get('/', (req, res) => {
  sendSuccess(res, 'docs.get', referenceFor(req));
});

router.get('/postman', (req, res) => {
  res.attachment('Alghalib-Postman-Collection.json');
  res.send(JSON.stringify(buildPostman(referenceFor(req)), null, 2));
});

export default router;
