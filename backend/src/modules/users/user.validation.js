import { validateBody } from '../../utils/validate.js';

export const ROLES = ['admin', 'mechanic'];

// الحدود = أحجام الأعمدة في القاعدة (users)
export const fields = {
  name: { type: 'string', required: true, min: 3, max: 100 },
  username: { type: 'string', required: true, min: 3, max: 50, pattern: /^[A-Za-z0-9._-]+$/ },
  // bcrypt يقرأ أول 72 بايت فقط، فالحد بالبايت لا بالحرف
  password: { type: 'string', required: true, min: 6, maxBytes: 72, trim: false },
  role: { type: 'string', enum: ROLES },
  is_active: { type: 'boolean' },
};

export const validateCreateUser = validateBody({
  name: fields.name,
  username: fields.username,
  password: fields.password,
  role: { ...fields.role, default: 'mechanic' },
});

export const validateUpdateUser = validateBody(
  {
    name: fields.name,
    username: fields.username,
    password: fields.password,
    role: fields.role,
    is_active: fields.is_active,
  },
  { partial: true, atLeastOne: true }
);
