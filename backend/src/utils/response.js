import { t } from '../i18n/messages.js';

/** رد نجاح موحّد: { success, message, data, meta? }، والرسالة بلغة الطلب */
function send(res, statusCode, key, data, meta) {
  const body = { success: true, message: t(res.req.lang, key), data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
}

export const sendSuccess = (res, key, data, meta) => send(res, 200, key, data, meta);

export const sendCreated = (res, key, data, meta) => send(res, 201, key, data, meta);
