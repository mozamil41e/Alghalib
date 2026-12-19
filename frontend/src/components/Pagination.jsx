import Icon from './Icon.jsx';
import { useI18n } from '../context/I18nContext.jsx';

/**
 * أرقام الصفحات المعروضة: الأولى والأخيرة وما حول الحالية، و'…' مكان كل فجوة أكبر من صفحة.
 * حتى 7 صفحات تظهر كلها.
 */
export function pageList(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const shown = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach(n => shown.add(n));
  if (page >= pages - 2) [pages - 3, pages - 2, pages - 1].forEach(n => shown.add(n));
  const nums = [...shown].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out = [];
  nums.forEach((n, i) => {
    const gap = i > 0 ? n - nums[i - 1] : 1;
    // فجوة صفحة واحدة تُكتب رقماً: "…" مكان رقم واحد لا يوفّر مكاناً
    if (gap === 2) out.push(n - 1);
    else if (gap > 2) out.push('…');
    out.push(n);
  });
  return out;
}

const cell = 'inline-flex size-10 items-center justify-center rounded-md text-label font-semibold transition duration-[120ms]';

/** تنقّل بين الصفحات: أرقام على الشاشات العريضة، و"صفحة س من ص" على الجوال */
export default function Pagination({ page, pages, onChange }) {
  const { t } = useI18n();
  if (pages <= 1) return null;

  const arrow = (target, icon, label) => (
    <button
      type="button"
      onClick={() => onChange(target)}
      disabled={target < 1 || target > pages}
      aria-label={label}
      className={`${cell} border border-outline bg-surface-container text-on-surface hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {/* السهم يتبع اتجاه القراءة: "السابق" يشير يميناً بالعربية */}
      <Icon name={icon} size={22} className="rtl:-scale-x-100" />
    </button>
  );

  return (
    <nav aria-label={t('pagination.label')} className="mt-xl flex items-center justify-center gap-xs">
      {arrow(page - 1, 'chevron_left', t('pagination.previous'))}

      <p className="px-md text-label text-on-surface-variant sm:hidden" aria-current="page">
        {t('pagination.pageOf', { page, pages })}
      </p>

      <ul className="hidden items-center gap-xs sm:flex">
        {pageList(page, pages).map((n, i) =>
          n === '…' ? (
            <li key={`gap-${i}`} aria-hidden="true" className="w-6 text-center text-on-surface-variant">
              …
            </li>
          ) : (
            <li key={n}>
              <button
                type="button"
                onClick={() => onChange(n)}
                aria-label={t('pagination.page', { page: n })}
                aria-current={n === page ? 'page' : undefined}
                className={`${cell} ${
                  n === page
                    ? 'bg-primary text-on-primary'
                    : 'border border-outline bg-surface-container text-on-surface hover:bg-surface'
                }`}
              >
                {n}
              </button>
            </li>
          )
        )}
      </ul>

      {arrow(page + 1, 'chevron_right', t('pagination.next'))}
    </nav>
  );
}
