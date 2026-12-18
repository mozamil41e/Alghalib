import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { applyToDocument, getDir, getLang, setLang, subscribe, translate } from '../i18n/i18n.js';

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const lang = useSyncExternalStore(subscribe, getLang);

  useEffect(() => applyToDocument(lang), [lang]);

  const t = useCallback((key, params) => translate(key, params, lang), [lang]);
  const value = useMemo(() => ({ lang, dir: getDir(lang), t, setLang }), [lang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
