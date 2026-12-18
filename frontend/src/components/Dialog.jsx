import { useEffect, useId, useRef } from 'react';
import Button from './Button.jsx';
import { useI18n } from '../context/I18nContext.jsx';

/** نافذة حوار: Escape يغلقها، والتركيز داخلها ثم يعود لما قبلها */
export default function Dialog({ open, title, onClose, children, footer }) {
  const titleId = useId();
  const panel = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const focusable = panel.current?.querySelector('input, textarea, select, button:not([data-close])');
    (focusable ?? panel.current)?.focus();
    const onKey = e => {
      if (e.key === 'Escape') closeRef.current?.();
      if (e.key === 'Tab' && panel.current) {
        const items = [...panel.current.querySelectorAll('button, input, textarea, select, a[href]')].filter(el => !el.disabled);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-40 flex items-end justify-center bg-primary/40 sm:items-center sm:p-lg" onMouseDown={e => e.target === e.currentTarget && onClose?.()}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="flex max-h-[90dvh] w-full max-w-dialog animate-enter flex-col gap-lg overflow-y-auto rounded-t-xl bg-surface-container p-2xl shadow-float outline-none sm:rounded-xl"
      >
        <h2 id={titleId} className="text-h2 font-bold">
          {title}
        </h2>
        {children}
        {footer && <div className="flex flex-wrap justify-end gap-sm">{footer}</div>}
      </div>
    </div>
  );
}

/** تأكيد إجراء (حذف، إلغاء، تعطيل) */
export function ConfirmDialog({ open, title, message, confirmLabel, tone = 'destructive', loading, onConfirm, onClose }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      title={title}
      onClose={loading ? undefined : onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-body text-on-surface-variant">{message}</p>
    </Dialog>
  );
}
