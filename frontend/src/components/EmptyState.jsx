import Icon from './Icon.jsx';

export default function EmptyState({ icon = 'inbox', title, children, action }) {
  return (
    <div className="flex flex-col items-center gap-md rounded-lg border border-dashed border-outline bg-surface-container px-lg py-3xl text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-surface text-on-surface-variant">
        <Icon name={icon} size={28} />
      </span>
      <p className="text-title font-semibold">{title}</p>
      {children && <p className="text-body text-on-surface-variant">{children}</p>}
      {action}
    </div>
  );
}

/** حالة خطأ مع زر إعادة المحاولة */
export function ErrorState({ error, onRetry, retryLabel }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-md rounded-lg border border-error/20 bg-status-cancelled-bg px-lg py-2xl text-center text-error">
      <Icon name={error?.code === 'NETWORK_ERROR' ? 'wifi_off' : 'error'} size={28} />
      <p className="text-label">{error?.message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="min-h-12 rounded-md border border-error/30 bg-surface-container px-xl text-button font-semibold">
          {retryLabel}
        </button>
      )}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-md bg-outline/70 ${className}`} />;
}
