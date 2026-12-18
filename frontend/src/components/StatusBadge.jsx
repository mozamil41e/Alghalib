import { useI18n } from '../context/I18nContext.jsx';

export const STATUSES = ['pending', 'in_progress', 'completed', 'cancelled'];

const STYLES = {
  pending: 'bg-status-draft-bg text-status-draft',
  in_progress: 'bg-status-progress-bg text-status-progress',
  completed: 'bg-status-completed-bg text-status-completed',
  cancelled: 'bg-status-cancelled-bg text-status-cancelled',
};

/** شارة الحالة: لون ونص معاً، لا لون وحده */
export default function StatusBadge({ status }) {
  const { t } = useI18n();
  return (
    <span className={`inline-flex shrink-0 items-center gap-xs rounded-full px-md py-xs text-caption font-semibold ${STYLES[status]}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {t(`status.${status}`)}
    </span>
  );
}
