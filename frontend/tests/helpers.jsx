import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import App from '../src/App.jsx';
import { I18nProvider } from '../src/context/I18nContext.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';
import { authApi } from '../src/services/endpoints.js';
import { session } from '../src/services/session.js';

export const mechanic = { id: 2, name: 'أحمد علي', username: 'ahmed', role: 'mechanic', is_active: true };
export const admin = { id: 1, name: 'مدير الورشة', username: 'boss', role: 'admin', is_active: true };

/** يعرض التطبيق كاملاً على مسار، مسجّل الدخول بالمستخدم المعطى (أو لا) */
export function renderApp(path, { user } = {}) {
  if (user) {
    session.setToken('test-token', true);
    vi.mocked(authApi.me).mockResolvedValue(user);
  }
  return render(
    <MemoryRouter initialEntries={[path]}>
      <I18nProvider>
        <ToastProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ToastProvider>
      </I18nProvider>
    </MemoryRouter>
  );
}

export const order = (overrides = {}) => ({
  id: 15,
  repair_number: 'WS-2026-00015',
  name_car: 'تويوتا كامري 2020',
  number_car: 'ABC 1234',
  owner: 'محمد أحمد',
  whatsapp_number: '+966551234567',
  description: 'صوت في المحرك',
  status: 'in_progress',
  created_by: mechanic.id,
  created_by_name: mechanic.name,
  closed_by: null,
  closed_by_name: null,
  items_count: 0,
  items: [],
  created_at: '2026-12-18T10:00:00.000Z',
  updated_at: '2026-12-18T10:05:00.000Z',
  ...overrides,
});

export const item = (overrides = {}) => ({
  id: 7,
  repair_order_id: 15,
  item: 'تغيير زيت المحرك',
  description: null,
  created_at: '2026-12-18T10:05:00.000Z',
  ...overrides,
});
