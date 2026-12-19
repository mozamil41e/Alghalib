import { api, unwrap } from './api.js';
import { cache, keys } from './cache.js';

// دالة لكل مسار في الـ API. الصفحات لا تستعمل axios مباشرة.

export const authApi = {
  login: body => api.post('/auth/login', body).then(unwrap),
  me: () => api.get('/auth/me').then(unwrap),
  changePassword: body => api.patch('/auth/me/password', body).then(unwrap),
  register: body => api.post('/auth/register', body).then(unwrap),
};

export const usersApi = {
  list: () => api.get('/users').then(unwrap),
  get: id => api.get(`/users/${id}`).then(unwrap),
  update: (id, body) => api.patch(`/users/${id}`, body).then(unwrap),
  deactivate: id => api.delete(`/users/${id}`).then(unwrap),
};

export const repairsApi = {
  /** يرجع { data, meta } */
  list: (params, { signal } = {}) => api.get('/repairs', { params, signal }).then(r => ({ data: r.data.data, meta: r.data.meta })),
  stats: () => api.get('/repairs/stats').then(unwrap),
  get: id => api.get(`/repairs/${id}`).then(unwrap),
  create: body => api.post('/repairs', body).then(unwrap),
  update: (id, body) => api.patch(`/repairs/${id}`, body).then(unwrap),
  complete: id => api.patch(`/repairs/${id}/complete`).then(unwrap),
  remove: id => api.delete(`/repairs/${id}`).then(unwrap),
  addItem: (id, body) => api.post(`/repairs/${id}/items`, body).then(unwrap),
  updateItem: (id, itemId, body) => api.patch(`/repairs/${id}/items/${itemId}`, body).then(unwrap),
  removeItem: (id, itemId) => api.delete(`/repairs/${id}/items/${itemId}`).then(unwrap),
};

// بيانات الورشة نادراً ما تتغيّر: تُجلب مرة في الجلسة (كانت مع كل تفاصيل طلب وكل تقرير)
let settingsRequest = null;
export const settingsApi = {
  get: () => {
    const saved = cache.get(keys.settings);
    if (saved) return Promise.resolve(saved);
    settingsRequest ??= api
      .get('/settings')
      .then(unwrap)
      .then(data => (cache.set(keys.settings, data), data))
      .finally(() => (settingsRequest = null));
    return settingsRequest;
  },
  update: body =>
    api
      .patch('/settings', body)
      .then(unwrap)
      .then(data => (cache.set(keys.settings, data), data)),
};

export const docsApi = {
  get: () => api.get('/docs').then(unwrap),
  /** ملف Postman كـ Blob (الرابط العادي لا يحمل التوكن) */
  postman: () => api.get('/docs/postman', { responseType: 'blob' }).then(r => r.data),
};
