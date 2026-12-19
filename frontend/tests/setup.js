import * as matchers from '@testing-library/jest-dom/matchers';
import { afterEach, expect } from 'vitest';
import { cleanup } from '@testing-library/react';
import { cache } from '../src/services/cache.js';

// تسجيل مطابقات jest-dom على expect نفسه الذي تستعمله الاختبارات.
// '@testing-library/jest-dom/vitest' كان يسجّلها أحياناً على نسخة أخرى، فتفشل
// اختبارات الشاشات بـ "Invalid Chai property: toBeInTheDocument" في أول تشغيل بعد تعديل.
expect.extend(matchers);

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  cache.clear(); // ذاكرة الردود في الوحدة نفسها: لا تنتقل بين الاختبارات
});
