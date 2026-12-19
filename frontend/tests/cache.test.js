import { beforeEach, describe, expect, it, vi } from 'vitest';

// الـ API الحقيقي مستبدل: نعدّ الطلبات التي تخرج إلى الخادم
vi.mock('../src/services/api.js', () => ({
  api: { get: vi.fn(), patch: vi.fn() },
  unwrap: r => r.data.data,
}));

const { api } = await import('../src/services/api.js');
const { settingsApi } = await import('../src/services/endpoints.js');
const { cache, forgetLists, keys, rememberOrder } = await import('../src/services/cache.js');
const { session } = await import('../src/services/session.js');

const reply = data => Promise.resolve({ data: { data } });

beforeEach(() => {
  cache.clear();
  vi.mocked(api.get).mockReset();
  vi.mocked(api.patch).mockReset();
});

describe('workshop settings', () => {
  it('are fetched once per session, also when asked twice at the same time', async () => {
    vi.mocked(api.get).mockReturnValue(reply({ name: 'الغالب' }));
    const [a, b] = await Promise.all([settingsApi.get(), settingsApi.get()]);
    await settingsApi.get();
    expect(a).toEqual({ name: 'الغالب' });
    expect(b).toEqual({ name: 'الغالب' });
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it('take the saved values after an update, without another request', async () => {
    vi.mocked(api.patch).mockReturnValue(reply({ name: 'ورشة الغالب' }));
    await settingsApi.update({ name: 'ورشة الغالب' });
    expect(await settingsApi.get()).toEqual({ name: 'ورشة الغالب' });
    expect(api.get).not.toHaveBeenCalled();
  });

  it('are fetched again after the session changes (sign out, another user)', async () => {
    vi.mocked(api.get).mockReturnValue(reply({ name: 'الغالب' }));
    await settingsApi.get();
    session.clear();
    await settingsApi.get();
    expect(api.get).toHaveBeenCalledTimes(2);
  });
});

describe('saved orders', () => {
  const card = (id, extra) => ({ id, status: 'pending', items_count: 0, ...extra });

  it('update an edited order inside every saved list', () => {
    cache.set(keys.list({ page: 1 }), { data: [card(1), card(2)], meta: {} });
    cache.set(keys.list({ status: 'pending', page: 1 }), { data: [card(2)], meta: {} });
    cache.set(keys.stats, { total: 2 });

    rememberOrder({ id: 2, status: 'completed', items: [{ id: 9 }] });

    expect(cache.get(keys.list({ page: 1 })).data).toEqual([card(1), card(2, { status: 'completed', items_count: 1 })]);
    expect(cache.get(keys.list({ status: 'pending', page: 1 })).data[0]).toMatchObject({ status: 'completed', items_count: 1 });
    expect(cache.get(keys.order(2))).toMatchObject({ status: 'completed' });
    expect(cache.get(keys.stats)).toBeUndefined();
  });

  it('forget the lists after a new or deleted order', () => {
    cache.set(keys.list({ page: 1 }), { data: [], meta: {} });
    cache.set(keys.order(1), card(1));
    forgetLists();
    expect(cache.get(keys.list({ page: 1 }))).toBeUndefined();
    expect(cache.get(keys.order(1))).toEqual(card(1));
  });

  it('keep at most 60 entries, dropping the oldest', () => {
    for (let i = 0; i < 65; i++) cache.set(`k${i}`, i);
    expect(cache.get('k0')).toBeUndefined();
    expect(cache.get('k64')).toBe(64);
  });
});
