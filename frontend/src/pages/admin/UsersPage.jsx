import { Link } from 'react-router';
import Icon from '../../components/Icon.jsx';
import Card from '../../components/Card.jsx';
import EmptyState, { ErrorState, Skeleton } from '../../components/EmptyState.jsx';
import { Page } from '../../components/Layout.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { usersApi } from '../../services/endpoints.js';
import { initials } from '../../utils/format.js';
import { forwardIcon } from '../../utils/icons.js';

export default function UsersPage() {
  const { t, dir } = useI18n();
  const { data: users, error, loading, reload } = useAsync(() => usersApi.list(), []);

  const addLink = (
    <Link to="/admin/users/new" className="inline-flex min-h-12 items-center gap-sm rounded-md bg-primary px-xl text-button font-semibold text-on-primary transition hover:opacity-90">
      <Icon name="person_add" className="text-gold" />
      {t('users.add')}
    </Link>
  );

  return (
    <Page wide>
      <header className="mb-2xl flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1 className="text-h1 font-bold">{t('users.title')}</h1>
          {users && <p className="text-body text-on-surface-variant">{t('users.count', { count: users.length })}</p>}
        </div>
        {addLink}
      </header>

      {error ? (
        <ErrorState error={error} onRetry={reload} retryLabel={t('common.retry')} />
      ) : loading ? (
        <div className="flex flex-col gap-md" aria-busy="true">
          {[0, 1, 2].map(i => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState icon="group" title={t('users.empty')} action={addLink} />
      ) : (
        <Card as="ul" className="divide-y divide-outline overflow-hidden">
          {users.map(u => (
            <li key={u.id}>
              <Link to={`/admin/users/${u.id}`} className="flex min-h-[72px] items-center gap-md px-lg py-md hover:bg-surface">
                <span
                  className={`flex size-11 shrink-0 items-center justify-center rounded-full text-label font-bold ${
                    u.is_active ? 'bg-primary text-on-primary' : 'bg-outline text-on-surface-variant'
                  }`}
                >
                  {initials(u.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-title font-semibold">{u.name}</p>
                  <p className="ltr text-start text-caption text-on-surface-variant">@{u.username}</p>
                </div>
                <span className={`rounded-full px-md py-[2px] text-caption font-semibold ${u.role === 'admin' ? 'bg-primary text-on-primary' : 'bg-secondary text-on-secondary'}`}>
                  {t(`roles.${u.role}`)}
                </span>
                {!u.is_active && (
                  <span className="rounded-full bg-status-cancelled-bg px-md py-[2px] text-caption font-semibold text-status-cancelled">{t('users.inactive')}</span>
                )}
                <Icon name={forwardIcon(dir)} className="text-on-surface-variant" />
              </Link>
            </li>
          ))}
        </Card>
      )}
    </Page>
  );
}
