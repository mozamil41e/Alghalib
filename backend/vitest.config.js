import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    globalSetup: './tests/setup/global-setup.js',
    env: { NODE_ENV: 'test' },
    // قاعدة اختبار واحدة مشتركة: الملفات تعمل واحداً بعد الآخر
    fileParallelism: false,
    // ذاكرة الوحدات على القرص تجريبية: سجلّ قديم فيها أفشل التشغيل محلياً ("failed to find the runner")
    fsModuleCache: false,
  },
});
