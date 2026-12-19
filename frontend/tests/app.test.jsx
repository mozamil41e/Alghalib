import './mocks.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { admin, item, mechanic, order, renderApp } from './helpers.jsx';
import { authApi, docsApi, repairsApi, settingsApi, usersApi } from '../src/services/endpoints.js';
import { __resetLang } from '../src/i18n/i18n.js';

beforeEach(() => {
  vi.clearAllMocks();
  __resetLang('ar');
  repairsApi.list.mockResolvedValue({ data: [], meta: { count: 0, total: 0, page: 1, limit: 20, pages: 0 } });
  repairsApi.stats.mockResolvedValue({ total: 0, pending: 0, in_progress: 0, completed: 0, cancelled: 0 });
  settingsApi.get.mockResolvedValue({ name: 'الغالب', address: null, phone: null });
});

describe('sign in', () => {
  it('signs in and shows the orders', async () => {
    authApi.login.mockResolvedValue({ token: 'tok', user: mechanic });
    renderApp('/');
    const user = userEvent.setup();

    expect(await screen.findByRole('heading', { name: 'الغالب' })).toBeInTheDocument();
    await user.type(screen.getByLabelText(/اسم المستخدم/), 'ahmed');
    await user.type(screen.getByLabelText(/^كلمة المرور/, { selector: 'input' }), 'secret123');
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }));

    expect(authApi.login).toHaveBeenCalledWith({ username: 'ahmed', password: 'secret123' });
    expect(await screen.findByText(/أحمد/, { selector: 'h1' })).toBeInTheDocument();
    expect(localStorage.getItem('alghalib.token')).toBe('tok');
  });

  it('keeps the token for the session only without "remember me"', async () => {
    authApi.login.mockResolvedValue({ token: 'tok', user: mechanic });
    renderApp('/login');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/اسم المستخدم/), 'ahmed');
    await user.type(screen.getByLabelText(/^كلمة المرور/, { selector: 'input' }), 'secret123');
    await user.click(screen.getByLabelText('تذكرني على هذا الجهاز'));
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }));
    await waitFor(() => expect(sessionStorage.getItem('alghalib.token')).toBe('tok'));
    expect(localStorage.getItem('alghalib.token')).toBeNull();
  });

  it("shows the server's message on failure", async () => {
    authApi.login.mockRejectedValue({ code: 'INVALID_CREDENTIALS', message: 'اسم المستخدم أو كلمة المرور غير صحيحة', fieldErrors: {} });
    renderApp('/login');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/اسم المستخدم/), 'ahmed');
    await user.type(screen.getByLabelText(/^كلمة المرور/, { selector: 'input' }), 'wrong');
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('اسم المستخدم أو كلمة المرور غير صحيحة');
  });

  it('checks empty fields before calling the API', async () => {
    renderApp('/login');
    await userEvent.setup().click(screen.getByRole('button', { name: 'تسجيل الدخول' }));
    expect(screen.getByText('أدخل اسم المستخدم')).toBeInTheDocument();
    expect(screen.getByText('أدخل كلمة المرور')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });
});

describe('guards', () => {
  it('sends a visitor to sign in, then back to the page asked for', async () => {
    authApi.login.mockResolvedValue({ token: 'tok', user: admin });
    docsApi.get.mockResolvedValue(docsReference());
    renderApp('/docs');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/اسم المستخدم/), 'boss');
    await user.type(screen.getByLabelText(/^كلمة المرور/, { selector: 'input' }), 'secret123');
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }));
    expect(await screen.findByRole('heading', { name: 'توثيق الـ API', level: 1 })).toBeInTheDocument();
  });

  it.each(['/docs', '/admin/users', '/admin/settings', '/admin/users/new'])('keeps a mechanic out of %s', async path => {
    renderApp(path, { user: mechanic });
    expect(await screen.findByText('ليس لديك صلاحية')).toBeInTheDocument();
    expect(docsApi.get).not.toHaveBeenCalled();
    expect(usersApi.list).not.toHaveBeenCalled();
  });

  it('shows the docs to an admin, from the API', async () => {
    docsApi.get.mockResolvedValue(docsReference());
    renderApp('/docs', { user: admin });
    expect(await screen.findByText('/auth/login')).toBeInTheDocument();
    expect(screen.getByText('INVALID_CREDENTIALS', { selector: 'td' })).toBeInTheDocument();
  });
});

describe('orders list', () => {
  it('shows the cards with status and item count', async () => {
    repairsApi.list.mockResolvedValue({
      data: [order({ items_count: 3 }), order({ id: 16, repair_number: 'WS-2026-00016', status: 'completed', items_count: 1 })],
      meta: { count: 2, total: 2, page: 1, limit: 20, pages: 1 },
    });
    renderApp('/', { user: mechanic });
    expect(await screen.findByText('لديك طلبان مسجلان')).toBeInTheDocument();
    expect(screen.getByText('3 بنود')).toBeInTheDocument();
    expect(screen.getByText('بند واحد')).toBeInTheDocument();
    expect(screen.getAllByText('مكتمل').length).toBeGreaterThan(0);
  });

  it('shows 12 orders a page and moves to the next page', async () => {
    repairsApi.list.mockImplementation(async ({ page }) => ({
      data: [order({ id: page, repair_number: `WS-2026-0000${page}` })],
      meta: { count: 1, total: 30, page, limit: 12, pages: 3 },
    }));
    renderApp('/', { user: mechanic });
    expect(await screen.findByText('WS-2026-00001')).toBeInTheDocument();
    expect(repairsApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, limit: 12 }), expect.anything());
    expect(screen.getByRole('button', { name: 'الصفحة السابقة' })).toBeDisabled();

    await userEvent.setup().click(screen.getByRole('button', { name: 'الصفحة التالية' }));
    expect(await screen.findByText('WS-2026-00002')).toBeInTheDocument();
    expect(repairsApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, limit: 12 }), expect.anything());
  });

  it('starts again from page 1 when the status filter changes', async () => {
    repairsApi.list.mockImplementation(async ({ page }) => ({
      data: [order({ id: page })],
      meta: { count: 1, total: 30, page, limit: 12, pages: 3 },
    }));
    renderApp('/?page=2', { user: mechanic });
    await waitFor(() => expect(repairsApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }), expect.anything()));
    await userEvent.setup().click(screen.getByRole('tab', { name: 'مكتمل' }));
    await waitFor(() => expect(repairsApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'completed', page: 1 }), expect.anything()));
  });

  it('shows the saved list at once when coming back from an order', async () => {
    repairsApi.list.mockResolvedValue({ data: [order()], meta: { count: 1, total: 1, page: 1, limit: 12, pages: 1 } });
    repairsApi.get.mockResolvedValue(order());
    renderApp('/', { user: mechanic });
    const user = userEvent.setup();
    await user.click(await screen.findByText('تويوتا كامري 2020'));
    await screen.findByRole('button', { name: 'إكمال الطلب' });

    // الخادم لا يرد هذه المرة: القائمة تظهر من النسخة المحفوظة
    repairsApi.list.mockReturnValue(new Promise(() => {}));
    await user.click(screen.getByRole('button', { name: 'رجوع' }));
    expect(await screen.findByText('لديك طلب واحد مسجل')).toBeInTheDocument();
    expect(screen.getByText('تويوتا كامري 2020')).toBeInTheDocument();
  });

  it('filters by status', async () => {
    renderApp('/', { user: mechanic });
    await screen.findByText('لا توجد طلبات بعد');
    await userEvent.setup().click(screen.getByRole('tab', { name: 'قيد التنفيذ' }));
    await waitFor(() => expect(repairsApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'in_progress' }), expect.anything()));
  });
});

describe('order details', () => {
  it('disables "complete" and says why when there are no items (rule 1)', async () => {
    repairsApi.get.mockResolvedValue(order());
    renderApp('/repairs/15', { user: mechanic });
    const button = await screen.findByRole('button', { name: 'إكمال الطلب' });
    expect(button).toBeDisabled();
    expect(screen.getByText('أضف بنداً واحداً على الأقل لإكمال الطلب')).toBeInTheDocument();
  });

  it('adds an item and enables "complete"', async () => {
    repairsApi.get.mockResolvedValueOnce(order()).mockResolvedValueOnce(order({ items_count: 1, items: [item()] }));
    repairsApi.addItem.mockResolvedValue(item());
    renderApp('/repairs/15', { user: mechanic });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'إضافة بند' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/البند/), 'تغيير زيت المحرك');
    await user.click(within(dialog).getByRole('button', { name: 'حفظ' }));

    expect(repairsApi.addItem).toHaveBeenCalledWith(15, { item: 'تغيير زيت المحرك', description: null });
    expect(await screen.findByText('تغيير زيت المحرك')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'إكمال الطلب' })).toBeEnabled();
  });

  it('deletes an item after confirming', async () => {
    repairsApi.get
      .mockResolvedValueOnce(order({ items_count: 1, items: [item()] }))
      .mockResolvedValueOnce(order({ items_count: 0, items: [] }));
    repairsApi.removeItem.mockResolvedValue({ id: 7, deleted: true });
    renderApp('/repairs/15', { user: mechanic });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'حذف تغيير زيت المحرك' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'حذف' }));
    expect(repairsApi.removeItem).toHaveBeenCalledWith(15, 7);
    expect(await screen.findByText('لا توجد بنود بعد')).toBeInTheDocument();
  });

  it('a closed order is read-only for the mechanic (rule 7)', async () => {
    repairsApi.get.mockResolvedValue(order({ status: 'completed', items_count: 1, items: [item()], closed_by: 2, closed_by_name: mechanic.name }));
    renderApp('/repairs/15', { user: mechanic });
    expect(await screen.findByText('هذا الطلب مغلق، ولا يعدّله إلا المدير.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'إضافة بند' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'تعديل' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /حذف تغيير/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'إعادة فتح الطلب' })).not.toBeInTheDocument();
  });

  it('the admin can reopen a closed order', async () => {
    repairsApi.get.mockResolvedValue(order({ status: 'cancelled', closed_by: 2 }));
    repairsApi.update.mockResolvedValue(order({ status: 'in_progress' }));
    renderApp('/repairs/15', { user: admin });
    await userEvent.setup().click(await screen.findByRole('button', { name: 'إعادة فتح الطلب' }));
    expect(repairsApi.update).toHaveBeenCalledWith(15, { status: 'in_progress' });
  });
});

describe('language', () => {
  it('switches to English and left-to-right', async () => {
    renderApp('/account', { user: mechanic });
    await userEvent.setup().click(await screen.findByRole('radio', { name: 'English' }));
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(await screen.findByRole('heading', { name: 'My account' })).toBeInTheDocument();
  });
});

function docsReference() {
  return {
    version: '2.0.0',
    base_url: 'http://localhost/api/v1',
    guide: [{ title: { ar: 'شكل الردود', en: 'Response shape' }, points: [{ ar: 'نقطة', en: 'point' }] }],
    groups: [
      {
        id: 'auth',
        title: { ar: 'الدخول', en: 'Auth' },
        endpoints: [
          {
            id: 'login',
            method: 'POST',
            path: '/auth/login',
            access: 'public',
            title: { ar: 'تسجيل الدخول', en: 'Sign in' },
            params: [],
            query: [],
            body: [],
            errors: ['INVALID_CREDENTIALS'],
          },
        ],
      },
    ],
    errors: [{ code: 'INVALID_CREDENTIALS', status: 401, message: { ar: 'خطأ', en: 'Error' } }],
    field_errors: [],
  };
}
