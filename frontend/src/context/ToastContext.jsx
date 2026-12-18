import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';

const ToastContext = createContext(null);

/** رسائل قصيرة بعد الحفظ أو الخطأ، تختفي وحدها */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const show = useCallback((message, { tone = 'success', duration = 3500 } = {}) => {
    const id = ++nextId.current;
    setToasts(list => [...list, { id, message, tone }]);
    setTimeout(() => setToasts(list => list.filter(t => t.id !== id)), duration);
  }, []);

  const value = useMemo(() => ({ success: m => show(m), error: m => show(m, { tone: 'error', duration: 5000 }) }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="no-print pointer-events-none fixed inset-x-0 bottom-[88px] z-50 flex flex-col items-center gap-sm px-lg lg:bottom-2xl"
        role="status"
        aria-live="polite"
      >
        {toasts.map(t => (
          <div
            key={t.id}
            className={`pointer-events-auto flex max-w-form animate-enter items-center gap-sm rounded-md px-lg py-md text-label shadow-float ${
              t.tone === 'error' ? 'bg-error text-on-error' : 'bg-primary text-on-primary'
            }`}
          >
            <Icon name={t.tone === 'error' ? 'error' : 'check_circle'} className={t.tone === 'error' ? '' : 'text-gold'} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
