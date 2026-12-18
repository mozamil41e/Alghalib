import { Router } from 'express';
import pool from '../../config/database.js';
import { authenticate, restrictTo } from '../../middlewares/auth.middleware.js';
import { sendSuccess } from '../../utils/response.js';
import { validateBody } from '../../utils/validate.js';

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

async function readSettings() {
  const [[row]] = await pool.execute('SELECT name, address, phone, updated_at FROM workshop_settings WHERE id = 1');
  return row;
}

router.use(authenticate);

router.get('/', async (req, res) => {
  sendSuccess(res, 'settings.get', await readSettings());
});

router.patch('/', restrictTo('admin'), validateSettings, async (req, res) => {
  const columns = Object.keys(req.body); // من المدقق فقط: name, address, phone
  await pool.execute(
    `UPDATE workshop_settings SET ${columns.map(c => `${c} = ?`).join(', ')} WHERE id = 1`,
    columns.map(c => req.body[c])
  );
  sendSuccess(res, 'settings.update', await readSettings());
});

export default router;
