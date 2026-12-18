import { useI18n } from '../context/I18nContext.jsx';

/** اختيار اللغة (العربية / English) */
export default function LanguageSwitch({ compact = false }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="radiogroup" aria-label={t('account.language')} className="inline-flex rounded-full border border-outline bg-surface-container p-xs">
      {[
        ['ar', 'العربية'],
        ['en', 'English'],
      ].map(([code, name]) => (
        <button
          key={code}
          type="button"
          role="radio"
          aria-checked={lang === code}
          lang={code}
          onClick={() => setLang(code)}
          className={`rounded-full px-md text-label font-semibold transition duration-[120ms] ${compact ? 'min-h-9' : 'min-h-10'} ${
            lang === code ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
