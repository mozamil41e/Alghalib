import { Router } from 'express';
import pool from '../../config/database.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../utils/response.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { backendRoot } from '../../config/env.js';

const { version } = JSON.parse(readFileSync(join(backendRoot, 'package.json'), 'utf8'));

// فحص عام بلا توكن: الخادم يعمل وقاعدة البيانات تجيب
const router = Router();

router.get('/', async (req, res) => {
  try {
    await pool.query('SELECT 1');
  } catch {
    throw new ApiError(503, 'SERVICE_UNAVAILABLE');
  }
  sendSuccess(res, 'health.ok', { status: 'ok', database: 'up', version, time: new Date().toISOString() });
});

export default router;
