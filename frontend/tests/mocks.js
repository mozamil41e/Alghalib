import { vi } from 'vitest';

// طبقة الخدمات مزيّفة: الاختبارات تختبر سلوك الواجهة لا axios
vi.mock('../src/services/endpoints.js', () => ({
  authApi: { login: vi.fn(), me: vi.fn(), changePassword: vi.fn(), register: vi.fn() },
  usersApi: { list: vi.fn(), get: vi.fn(), update: vi.fn(), deactivate: vi.fn() },
  repairsApi: {
    list: vi.fn(),
    stats: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    complete: vi.fn(),
    remove: vi.fn(),
    addItem: vi.fn(),
    updateItem: vi.fn(),
    removeItem: vi.fn(),
  },
  settingsApi: { get: vi.fn(), update: vi.fn() },
  docsApi: { get: vi.fn(), postman: vi.fn() },
}));
