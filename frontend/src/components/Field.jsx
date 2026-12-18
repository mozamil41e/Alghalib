import { useId, useState } from 'react';
import Icon from './Icon.jsx';
import { useI18n } from '../context/I18nContext.jsx';

const inputBase =
  'w-full min-h-12 rounded-md border bg-surface-container px-lg text-body text-on-surface placeholder:text-on-surface-variant/70 outline-none transition duration-[120ms] focus:border-gold focus:ring-1 focus:ring-gold disabled:bg-surface disabled:text-on-surface-variant';

/** غلاف الحقل: العنوان فوقه، والنجمة للمطلوب، والخطأ أو التلميح تحته */
export function FieldShell({ id, label, required, error, hint, extra, children }) {
  return (
    <div className="flex flex-col gap-sm">
      <div className="flex items-baseline justify-between gap-md">
        <label htmlFor={id} className="text-label font-semibold text-on-surface">
          {label}
          {required && (
            <span className="ms-xs text-error" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {extra}
      </div>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="flex items-center gap-xs text-caption text-error">
          <Icon name="error" size={16} />
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-msg`} className="text-caption text-on-surface-variant">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function a11y(id, required, error, hint) {
  return {
    id,
    'aria-required': required || undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error || hint ? `${id}-msg` : undefined,
  };
}

export function TextField({ label, required, error, hint, ltr, className = '', ...props }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} required={required} error={error} hint={hint}>
      <input
        {...a11y(id, required, error, hint)}
        dir={ltr ? 'ltr' : undefined}
        className={`${inputBase} ${error ? 'border-error' : 'border-outline'} ${ltr ? 'text-left' : ''} ${className}`}
        {...props}
      />
    </FieldShell>
  );
}

export function TextArea({ label, required, error, hint, maxLength, value = '', rows = 4, ...props }) {
  const id = useId();
  const counter = maxLength ? (
    <span className="ltr text-caption text-on-surface-variant">
      {[...value].length} / {maxLength}
    </span>
  ) : null;
  return (
    <FieldShell id={id} label={label} required={required} error={error} hint={hint} extra={counter}>
      <textarea
        {...a11y(id, required, error, hint)}
        rows={rows}
        maxLength={maxLength}
        value={value}
        className={`${inputBase} resize-y py-md ${error ? 'border-error' : 'border-outline'}`}
        {...props}
      />
    </FieldShell>
  );
}

export function PasswordField({ label, required, error, hint, ...props }) {
  const id = useId();
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <FieldShell id={id} label={label} required={required} error={error} hint={hint}>
      <div className="relative" dir="ltr">
        <input
          {...a11y(id, required, error, hint)}
          type={visible ? 'text' : 'password'}
          className={`${inputBase} pe-14 text-left ${error ? 'border-error' : 'border-outline'}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible(v => !v)}
          aria-label={visible ? t('common.hidePassword') : t('common.showPassword')}
          aria-pressed={visible}
          className="absolute inset-y-0 end-0 flex w-12 items-center justify-center rounded-e-md text-on-surface-variant hover:text-on-surface"
        >
          <Icon name={visible ? 'visibility' : 'visibility_off'} />
        </button>
      </div>
    </FieldShell>
  );
}

/** جوال سعودي: بادئة +966 ثابتة وتسعة أرقام */
export function PhoneField({ label, required, error, hint, value, onChange, ...props }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} required={required} error={error} hint={hint}>
      <div
        dir="ltr"
        className={`flex min-h-12 overflow-hidden rounded-md border bg-surface-container focus-within:border-gold focus-within:ring-1 focus-within:ring-gold ${
          error ? 'border-error' : 'border-outline'
        }`}
      >
        <span className="ltr flex items-center border-e border-outline bg-surface px-md text-label text-on-surface-variant">
          +966
        </span>
        <input
          {...a11y(id, required, error, hint)}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="5X XXX XXXX"
          value={value}
          onChange={onChange}
          className="ltr min-w-0 flex-1 bg-transparent px-md text-left text-body outline-none"
          {...props}
        />
      </div>
    </FieldShell>
  );
}

export function SelectField({ label, required, error, hint, children, ...props }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} required={required} error={error} hint={hint}>
      <select {...a11y(id, required, error, hint)} className={`${inputBase} ${error ? 'border-error' : 'border-outline'}`} {...props}>
        {children}
      </select>
    </FieldShell>
  );
}

/** حقل للقراءة فقط بخلفية السطح وأيقونة قفل */
export function ReadOnlyField({ label, value, ltr }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label}>
      <div
        id={id}
        className="flex min-h-12 items-center justify-between gap-sm rounded-md border border-outline bg-surface px-lg text-body text-on-surface-variant"
      >
        <span className={ltr ? 'ltr' : ''}>{value}</span>
        <Icon name="lock" size={18} />
      </div>
    </FieldShell>
  );
}
