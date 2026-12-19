import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import Icon from '../components/Icon.jsx';
import Button from '../components/Button.jsx';
import Alert from '../components/Alert.jsx';
import { PasswordField, TextField } from '../components/Field.jsx';
import LanguageSwitch from '../components/LanguageSwitch.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';

const EXPIRED_MESSAGES = {
  SESSION_REVOKED: 'login.sessionRevoked',
  TOKEN_EXPIRED: 'login.sessionExpired',
  ACCOUNT_DISABLED: 'login.accountDisabled',
};

export default function LoginPage() {
  const { status, login, expiredCode } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '', remember: true });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const from = location.state?.from ?? '/';
  if (status === 'signed-in') return <Navigate to={from} replace />;

  async function submit(e) {
    e.preventDefault();
    const missing = {};
    if (!form.username.trim()) missing.username = t('login.usernameRequired');
    if (!form.password) missing.password = t('login.passwordRequired');
    setErrors(missing);
    setError(null);
    if (Object.keys(missing).length) return;

    setLoading(true);
    try {
      await login(form.username.trim(), form.password, form.remember);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      setErrors(err.fieldErrors ?? {});
      setLoading(false);
    }
  }

  const notice = !error && expiredCode && EXPIRED_MESSAGES[expiredCode];

  return (
    <main className="flex min-h-[calc(100dvh-env(safe-area-inset-top))] flex-col items-center justify-center gap-2xl px-lg py-3xl">
      <div className="absolute end-lg top-[calc(env(safe-area-inset-top)+var(--spacing-lg))]">
        <LanguageSwitch compact />
      </div>
      <div className="flex flex-col items-center gap-md text-center">
        <span className="flex size-16 items-center justify-center rounded-lg bg-primary text-gold shadow-float">
          <Icon name="car_repair" size={36} />
        </span>
        <h1 className="text-display font-bold">{t('app.name')}</h1>
        <p className="text-body text-on-surface-variant">{t('login.subtitle')}</p>
      </div>

      <form
        onSubmit={submit}
        noValidate
        className="flex w-full max-w-form flex-col gap-lg rounded-xl border border-outline bg-surface-container p-2xl shadow-card"
      >
        {error && <Alert>{error}</Alert>}
        {notice && <Alert tone="warning">{t(notice)}</Alert>}
        <TextField
          label={t('login.username')}
          required
          ltr
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={50}
          value={form.username}
          onChange={e => setForm({ ...form, username: e.target.value })}
          error={errors.username}
        />
        <PasswordField
          label={t('login.password')}
          required
          autoComplete="current-password"
          value={form.password}
          onChange={e => setForm({ ...form, password: e.target.value })}
          error={errors.password}
        />
        <label className="flex min-h-12 cursor-pointer items-center gap-md text-label">
          <input
            type="checkbox"
            checked={form.remember}
            onChange={e => setForm({ ...form, remember: e.target.checked })}
            className="size-5 accent-primary"
          />
          {t('login.remember')}
        </label>
        <Button type="submit" loading={loading} icon="login" className="w-full">
          {t('login.submit')}
        </Button>
      </form>

      <p className="text-caption text-on-surface-variant">{t('login.noAccount')}</p>
    </main>
  );
}
