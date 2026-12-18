import { normalizeSaudiMobile, validateBody, validateQuery } from '../../utils/validate.js';

export const STATUSES = ['pending', 'in_progress', 'completed', 'cancelled'];
export const MAX_ITEMS_PER_CREATE = 50;

// الحدود = أحجام الأعمدة في القاعدة (repair_orders, repair_items)
const order = {
  name_car: { type: 'string', required: true, min: 2, max: 100 },
  number_car: { type: 'string', required: true, min: 2, max: 20 },
  owner: { type: 'string', required: true, min: 3, max: 100 },
  whatsapp_number: { type: 'string', required: true, max: 20, normalize: normalizeSaudiMobile },
  description: { type: 'string', max: 500, nullable: true },
};

export const itemFields = {
  item: { type: 'string', required: true, min: 2, max: 200 },
  description: { type: 'string', max: 500, nullable: true },
};

export const validateCreateRepair = validateBody({
  ...order,
  items: { type: 'array', max: MAX_ITEMS_PER_CREATE, of: itemFields },
});

export const validateUpdateRepair = validateBody(
  { ...order, status: { type: 'string', enum: STATUSES } },
  { partial: true, atLeastOne: true }
);

export const validateListQuery = validateQuery({
  status: { type: 'string', enum: STATUSES },
  q: { type: 'string', max: 100 },
  page: { type: 'integer', min: 1, max: 100000, default: 1 },
  limit: { type: 'integer', min: 1, max: 100, default: 50 },
});

export const validateCreateItem = validateBody(itemFields);

export const validateUpdateItem = validateBody(itemFields, { partial: true, atLeastOne: true });
