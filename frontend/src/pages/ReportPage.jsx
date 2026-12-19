import { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router';
import Button from '../components/Button.jsx';
import { ErrorState, Skeleton } from '../components/EmptyState.jsx';
import { TopBar } from '../components/Layout.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { repairsApi, settingsApi } from '../services/endpoints.js';
import { cache, keys, rememberOrder } from '../services/cache.js';
import logoUrl from '../assets/logo.svg';
import { formatDate } from '../utils/format.js';
import { displayPhone, whatsappLink } from '../utils/phone.js';
import { reportSummary } from '../utils/report.js';

/** تقرير A4 للطباعة أو الحفظ PDF من نافذة طباعة المتصفح */
export default function ReportPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { t, lang } = useI18n();
  const toast = useToast();
  const { data, error, loading, reload } = useAsync(
    () =>
      Promise.all([repairsApi.get(id), settingsApi.get()]).then(([order, settings]) => {
        rememberOrder(order);
        return { order, settings };
      }),
    [id]
  );
  // من صفحة التفاصيل: الطلب والإعدادات محفوظان، فيظهر التقرير فوراً والطلب يتحدّث في الخلفية
  const savedOrder = cache.get(keys.order(id));
  const savedSettings = cache.get(keys.settings);
  const view = data ?? (savedOrder && savedSettings ? { order: savedOrder, settings: savedSettings } : undefined);

  // ?print=1 من زر "طباعة" في التفاصيل
  const autoPrint = params.get('print') === '1';
  useEffect(() => {
    if (autoPrint && data) {
      const timer = setTimeout(() => window.print(), 300);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [autoPrint, data]);

  if (loading && !view) {
    return (
      <>
        <TopBar title={t('report.title')} />
        <main className="mx-auto max-w-sheet px-lg py-2xl">
          <Skeleton className="h-[600px]" />
        </main>
      </>
    );
  }
  if (error && (!view || error.status === 404 || error.status === 403)) {
    return (
      <>
        <TopBar title={t('report.title')} />
        <main className="mx-auto max-w-sheet px-lg py-2xl">
          <ErrorState error={error} onRetry={reload} retryLabel={t('common.retry')} />
        </main>
      </>
    );
  }

  const { order, settings } = view;
  const text = reportSummary(order, settings, t, lang);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: `${t('report.heading')} ${order.repair_number}`, text });
      } catch {
        // ألغى المستخدم المشاركة
      }
    } else {
      await navigator.clipboard?.writeText(text);
      toast.success(t('details.copied'));
    }
  }

  return (
    <>
      <TopBar title={t('report.title')} back={`/repairs/${order.id}`} />
      <main className="mx-auto w-full max-w-sheet px-lg py-2xl pb-[120px]">
        <article className="print-sheet flex flex-col gap-2xl rounded-xl border border-outline bg-white p-2xl shadow-float sm:p-3xl">
          <header className="flex items-start justify-between gap-lg border-b-2 border-primary pb-lg">
            <div className="flex flex-col gap-xs">
              <h1 className="text-h1 font-bold">{settings.name}</h1>
              {settings.address && <p className="text-body text-on-surface-variant">{settings.address}</p>}
              {settings.phone && <p className="ltr text-body text-on-surface-variant">{settings.phone}</p>}
            </div>
            <img src={logoUrl} alt={settings.name} width="96" height="96" className="size-24 shrink-0" />
          </header>

          <div className="flex flex-wrap items-end justify-between gap-md">
            <h2 className="text-h2 font-bold">{t('report.heading')}</h2>
            <div className="text-end text-label">
              <p className="ltr font-bold">{order.repair_number}</p>
              <p className="text-on-surface-variant">{formatDate(order.created_at, lang, { time: false })}</p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-lg rounded-lg bg-surface p-lg text-label">
            <Row label={t('orderForm.name_car')} value={order.name_car} />
            <Row label={t('orderForm.number_car')} value={<span className="ltr">{order.number_car}</span>} />
            <Row label={t('orderForm.owner')} value={order.owner} />
            <Row label={t('orderForm.whatsapp_number')} value={<span className="ltr">{displayPhone(order.whatsapp_number)}</span>} />
            <Row label={t('details.statusSection')} value={t(`status.${order.status}`)} />
          </dl>

          {order.description && (
            <section>
              <h3 className="mb-sm text-title font-semibold">{t('orderForm.description')}</h3>
              <p className="text-body whitespace-pre-line">{order.description}</p>
            </section>
          )}

          <section>
            <h3 className="mb-sm text-title font-semibold">{t('items.section')}</h3>
            {order.items.length === 0 ? (
              <p className="text-body text-on-surface-variant">{t('details.noItems')}</p>
            ) : (
              <table className="w-full border-collapse text-start text-body">
                <thead>
                  <tr className="bg-primary text-on-primary">
                    <th scope="col" className="w-12 p-md text-center text-label">#</th>
                    <th scope="col" className="p-md text-start text-label">{t('report.itemColumn')}</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, i) => (
                    <tr key={item.id} className="print-avoid-break border-b border-outline align-top">
                      <td className="ltr p-md text-center font-semibold">{i + 1}</td>
                      <td className="p-md">
                        <p className="font-semibold">{item.item}</p>
                        {item.description && <p className="text-on-surface-variant whitespace-pre-line">{item.description}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <footer className="print-avoid-break mt-lg grid grid-cols-2 gap-2xl border-t border-outline pt-lg text-label">
            <div>
              <p className="text-on-surface-variant">{t('details.mechanic')}</p>
              <p className="font-semibold">{order.created_by_name}</p>
            </div>
            <div>
              <p className="text-on-surface-variant">{t('report.signature')}</p>
              <div className="mt-2xl border-b border-on-surface-variant" />
            </div>
          </footer>
        </article>
      </main>

      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-outline bg-surface-container px-lg py-md pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="mx-auto grid max-w-sheet grid-cols-3 gap-md">
          <Button icon="share" className="px-sm" onClick={share}>
            {t('details.share')}
          </Button>
          <Button
            variant="secondary"
            icon="chat"
            className="px-sm"
            onClick={() => window.open(whatsappLink(order.whatsapp_number, text), '_blank', 'noopener')}
          >
            {t('details.whatsapp')}
          </Button>
          <Button variant="secondary" icon="print" className="px-sm" title={t('report.printHint')} onClick={() => window.print()}>
            {t('report.print')}
          </Button>
        </div>
      </div>
    </>
  );
}

function Row({ label, value }) {
  return (
    <div>
      <dt className="text-caption text-on-surface-variant">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
