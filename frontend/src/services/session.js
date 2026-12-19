import { cache } from './cache.js';

// التوكن: localStorage عند "تذكرني"، وإلا sessionStorage (يُمسح بإغلاق المتصفح)
const KEY = 'alghalib.token';
const listeners = new Set();

function safe(fn) {
  try {
    return fn();
  } catch {
    return null;
  }
}

export const session = {
  getToken() {
    return safe(() => localStorage.getItem(KEY)) ?? safe(() => sessionStorage.getItem(KEY));
  },

  setToken(token, remember) {
    this.clear();
    safe(() => (remember ? localStorage : sessionStorage).setItem(KEY, token));
  },

  /** يستبدل التوكن في المخزن نفسه (بعد تغيير كلمة المرور) */
  replaceToken(token) {
    const remembered = safe(() => localStorage.getItem(KEY)) !== null;
    this.setToken(token, remembered);
  },

  clear() {
    safe(() => localStorage.removeItem(KEY));
    safe(() => sessionStorage.removeItem(KEY));
    cache.clear(); // بيانات المستخدم السابق لا تبقى في الذاكرة
  },

  /** الجلسة انتهت من جهة الخادم (401 أو حساب معطّل) */
  expire(code) {
    this.clear();
    listeners.forEach(fn => fn(code));
  },

  onExpire(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
