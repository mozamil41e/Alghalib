import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import Icon from '../components/Icon.jsx';
import Button from '../components/Button.jsx';
import OrderCard, { OrderCardSkeleton } from '../components/OrderCard.jsx';
import EmptyState, { ErrorState } from '../components/EmptyState.jsx';
import { Page } from '../components/Layout.jsx';
import { STATUSES } from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useDebounced } from '../hooks/useDebounced.js';
import { repairsApi } from '../services/endpoints.js';
import { firstName, greetingKey, initials } from '../utils/format.js';

const PAGE_SIZE = 20;

export default function OrdersPage() {
  const { user, isAdmin } = useAuth();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const status = STATUSES.includes(params.get('status')) ? params.get('status') : '';
  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDebounced(search.trim());

  const [state, setState] = useState({ orders: [], meta: null, loading: true, error: null, loadingMore: false });

  // الفلتر والبحث في الرابط، فيبقيان عند الرجوع من التفاصيل
  useEffect(() => {
    const next = new URLSearchParams();
    if (status) next.set('status', status);
    if (q) next.set('q', q);
    setParams(next, { replace: true });
  }, [status, q, setParams]);

  useEffect(() => {
    let active = true;
    setState(s => ({ ...s, loading: true, error: null }));
    repairsApi
      .list({ status: status || undefined, q: q || undefined, limit: PAGE_SIZE, page: 1 })
      .then(({ data, meta }) => active && setState({ orders: data, meta, loading: false, error: null, loadingMore: false }))
      .catch(error => active && setState(s => ({ ...s, loading: false, error })));
    return () => {
      active = false;
    };
  }, [status, q, state.retry]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadMore() {
    setState(s => ({ ...s, loadingMore: true }));
    try {
      const { data, meta } = await repairsApi.list({ status: status || undefined, q: q || undefined, limit: PAGE_SIZE, page: state.meta.page + 1 });
      setState(s => ({ ...s, orders: [...s.orders, ...data], meta, loadingMore: false }));
    } catch (error) {
      setState(s => ({ ...s, loadingMore: false, error }));
    }
  }

  const setStatus = value => {
    const next = new URLSearchParams(params);
    if (value) next.set('status', value);
    else next.delete('status');
    setParams(next, { replace: true });
  };

  const filtered = Boolean(status || q);
  const total = state.meta?.total ?? 0;

  return (
    <Page wide={isAdmin}>
      <header className="mb-2xl flex items-center justify-between gap-md">
        <div className="min-w-0">
          <h1 className="text-h1 font-bold">
            {t(greetingKey(), { name: firstName(user.name) })}
          </h1>
          <p className="text-body text-on-surface-variant" aria-live="polite">
            {state.loading ? '\u00a0' : t(filtered ? 'orders.foundCount' : isAdmin ? 'orders.allCount' : 'orders.myCount', { count: total })}
          </p>
        </div>
        <Link
          to="/account"
          aria-label={t('nav.account')}
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-label font-bold text-on-primary"
        >
          {initials(user.name)}
        </Link>
      </header>

      <div className="sticky top-[env(safe-area-inset-top)] z-10 -mx-lg mb-lg flex flex-col gap-md bg-surface px-lg pt-sm pb-md">
        <div>
          <label className="relative block">
            <span className="sr-only">{t('orders.search')}</span>
            <Icon name="search" className="pointer-events-none absolute inset-y-0 start-lg my-auto text-on-surface-variant" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              maxLength={100}
              placeholder={t('orders.searchPlaceholder')}
              className="min-h-12 w-full rounded-md border border-outline bg-surface-container ps-[48px] pe-lg text-body outline-none focus:border-gold focus:ring-1 focus:ring-gold"
            />
          </label>
        </div>
        <div role="tablist" aria-label={t('orders.filter')} className="-mx-lg flex gap-sm overflow-x-auto px-lg pb-xs">
          {['', ...STATUSES].map(value => (
            <button
              key={value || 'all'}
              type="button"
              role="tab"
              aria-selected={status === value}
              onClick={() => setStatus(value)}
              className={`min-h-10 shrink-0 rounded-full px-lg text-label font-semibold transition duration-[120ms] ${
                status === value
                  ? 'bg-secondary text-on-secondary'
                  : 'border border-outline bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {value ? t(`status.${value}`) : t('orders.all')}
            </button>
          ))}
        </div>
      </div>

      {state.error && !state.orders.length ? (
        <ErrorState error={state.error} retryLabel={t('common.retry')} onRetry={() => setState(s => ({ ...s, retry: (s.retry ?? 0) + 1 }))} />
      ) : state.loading ? (
        <div className={`grid gap-md ${isAdmin ? 'lg:grid-cols-2 xl:grid-cols-3' : ''}`} aria-busy="true" aria-label={t('common.loading')}>
          {[0, 1, 2].map(i => (
            <OrderCardSkeleton key={i} />
          ))}
        </div>
      ) : state.orders.length === 0 ? (
        filtered ? (
          <EmptyState icon="search_off" title={t('orders.noResults')}>
            {t('orders.noResultsHint')}
          </EmptyState>
        ) : (
          <EmptyState
            icon="assignment"
            title={t('orders.empty')}
            action={
              <Link to="/repairs/new" className="inline-flex min-h-12 items-center gap-sm rounded-md bg-primary px-xl text-button font-semibold text-on-primary">
                <Icon name="add" className="text-gold" />
                {t('orders.add')}
              </Link>
            }
          >
            {t('orders.emptyHint')}
          </EmptyState>
        )
      ) : (
        <>
          <ul className={`grid gap-md ${isAdmin ? 'lg:grid-cols-2 xl:grid-cols-3' : ''}`}>
            {state.orders.map(order => (
              <li key={order.id}>
                <OrderCard order={order} showCreator={isAdmin} />
              </li>
            ))}
          </ul>
          {state.meta && state.meta.page < state.meta.pages && (
            <div className="mt-lg flex justify-center">
              <Button variant="secondary" loading={state.loadingMore} onClick={loadMore}>
                {t('orders.loadMore')}
              </Button>
            </div>
          )}
        </>
      )}

      <Link
        to="/repairs/new"
        className="no-print fixed end-lg bottom-[88px] z-20 inline-flex min-h-14 items-center gap-sm rounded-full bg-primary px-2xl text-button font-semibold text-on-primary shadow-float transition active:scale-[0.98] lg:bottom-2xl"
      >
        <Icon name="add" className="text-gold" size={24} />
        {t('orders.add')}
      </Link>
    </Page>
  );
}
