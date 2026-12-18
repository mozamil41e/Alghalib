import Icon from './Icon.jsx';

/** تنبيه عام أعلى النموذج */
export default function Alert({ tone = 'error', children, action }) {
  const tones = {
    error: 'bg-status-cancelled-bg text-error border-error/20',
    info: 'bg-status-progress-bg text-status-progress border-status-progress/20',
    warning: 'bg-status-draft-bg text-status-draft border-status-draft/20',
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start gap-sm rounded-md border p-md text-label ${tones[tone]}`}>
      <Icon name={tone === 'error' ? 'error' : 'info'} className="mt-[1px]" />
      <div className="flex-1">{children}</div>
      {action}
    </div>
  );
}
