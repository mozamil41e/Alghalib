import axios from 'axios';
import { getLang, translate } from '../i18n/i18n.js';
import { session } from './session.js';

export const api = axios.create({ baseURL: '/api/v1', timeout: 15000 });

// رموز تعني أن الجلسة انتهت: نمسح التوكن ونعود لشاشة الدخول
const SESSION_ENDED = new Set(['UNAUTHORIZED', 'INVALID_TOKEN', 'TOKEN_EXPIRED', 'SESSION_REVOKED', 'ACCOUNT_DISABLED']);

api.interceptors.request.use(config => {
  const token = session.getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['Accept-Language'] = getLang();
  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    const normalized = normalizeError(error);
    const sentToken = Boolean(error.config?.headers?.Authorization);
    if (sentToken && SESSION_ENDED.has(normalized.code)) session.expire(normalized.code);
    return Promise.reject(normalized);
  }
);

/**
 * خطأ موحّد للواجهة: { status, code, message, fieldErrors }
 * الرسالة من الخادم (مترجمة حسب Accept-Language)، وأخطاء الحقول مفهرسة باسم الحقل.
 */
export function normalizeError(error) {
  if (error?.code === 'ERR_CANCELED') return { status: 0, code: 'CANCELED', message: '', fieldErrors: {} };
  const body = error.response?.data;
  if (body && typeof body === 'object' && body.code) {
    const fieldErrors = {};
    for (const e of body.errors ?? []) fieldErrors[e.field] ??= e.message;
    return { status: error.response.status, code: body.code, message: body.message, fieldErrors };
  }
  if (error.response) {
    return { status: error.response.status, code: 'HTTP_ERROR', message: translate('errors.server'), fieldErrors: {} };
  }
  return { status: 0, code: 'NETWORK_ERROR', message: translate('errors.network'), fieldErrors: {} };
}

/** يرجع data من رد { success, data } */
export const unwrap = response => response.data.data;
