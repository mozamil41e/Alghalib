import { Link } from 'react-router';
import EmptyState from '../components/EmptyState.jsx';
import { useI18n } from '../context/I18nContext.jsx';

export default function ForbiddenPage() {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-form items-center px-lg">
      <EmptyState icon="lock" title={t('forbidden.title')} action={<Link to="/" className="min-h-12 inline-flex items-center rounded-md bg-primary px-xl text-button font-semibold text-on-primary">{t('notFound.home')}</Link>}>
        {t('forbidden.text')}
      </EmptyState>
    </main>
  );
}
