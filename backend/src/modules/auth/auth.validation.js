import { validateBody } from '../../utils/validate.js';
import { fields } from '../users/user.validation.js';

// الدخول لا يفرض نمط اسم المستخدم ولا الحد الأدنى: الخطأ يكون "بيانات غير صحيحة" فقط
export const validateLogin = validateBody({
  username: { type: 'string', required: true, max: 50 },
  password: { type: 'string', required: true, maxBytes: 72, trim: false },
});

export const validateChangePassword = validateBody({
  current_password: { type: 'string', required: true, maxBytes: 72, trim: false },
  new_password: fields.password,
});
