import { Link } from 'react-router';
import Icon from './Icon.jsx';
import StatusBadge from './StatusBadge.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { forwardIcon } from '../utils/icons.js';
import { formatDate } from '../utils/format.js';

/** بطاقة طلب: البطاقة كلها رابط للتفاصيل */
export default function OrderCard({ order, showCreator }) {
  const { t, dir, lang } = useI18n();
  return (
    <Link
      to={`/repairs/${order.id}`}
      className="flex flex-col gap-md rounded-lg border border-outline bg-surface-container p-lg shadow-card transition duration-[120ms] hover:border-on-surface-variant/40 active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-md">
        <div className="min-w-0">
          <h3 className="truncate text-title font-semibold">{order.name_car}</h3>
          <p className="text-caption text-on-surface-variant">
            {t('orders.number')}: <span className="ltr">{order.repair_number}</span>
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <div className="flex flex-wrap items-center gap-x-lg gap-y-sm border-t border-outline pt-md text-caption text-on-surface-variant">
        <span className="flex items-center gap-xs">
          <Icon name="person" size={16} />
          {order.owner}
        </span>
        <span className="ltr rounded-md border border-outline bg-surface px-sm py-[2px] text-label text-on-surface">{order.number_car}</span>
        {showCreator && (
          <span className="flex items-center gap-xs">
            <Icon name="engineering" size={16} />
            {order.created_by_name}
          </span>
        )}
        <span className="ms-auto flex items-center gap-xs">
          {t('orders.itemsCount', { count: order.items_count })}
          <Icon name={forwardIcon(dir)} size={18} />
        </span>
      </div>
      {showCreator && <p className="-mt-sm text-caption text-on-surface-variant">{formatDate(order.created_at, lang)}</p>}
    </Link>
  );
}

export function OrderCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-md rounded-lg border border-outline bg-surface-container p-lg">
      <div className="flex justify-between gap-md">
        <div className="flex flex-col gap-sm">
          <div className="h-5 w-40 animate-pulse rounded-md bg-outline" />
          <div className="h-4 w-28 animate-pulse rounded-md bg-outline" />
        </div>
        <div className="h-6 w-20 animate-pulse rounded-full bg-outline" />
      </div>
      <div className="h-px bg-outline" />
      <div className="h-4 w-3/4 animate-pulse rounded-md bg-outline" />
    </div>
  );
}
