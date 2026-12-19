import { useState } from 'react';
import { Link } from 'react-router';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Dialog from '../components/Dialog.jsx';
import Icon from '../components/Icon.jsx';
import LanguageSwitch from '../components/LanguageSwitch.jsx';
import Alert from '../components/Alert.jsx';
import { PasswordField } from '../components/Field.jsx';
import { Page } from '../components/Layout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { repairsApi } from '../services/endpoints.js';
import { keys } from '../services/cache.js';
import { initials } from '../utils/format.js';
import { forwardIcon } from '../utils/icons.js';

/* global __APP_VERSION__ */
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

export default function AccountPage() {
  const { user, isAdmin, logout } = useAuth();
  const { t, dir } = useI18n();
  const stats = useAsync(() => repairsApi.stats(), [], { cacheKey: keys.stats });
  const [passwordOpen, setPasswordOpen] = useState(false);

  const tiles = [
    { key: isAdmin ? 'account.totalAll' : 'account.totalMine', value: stats.data?.total, tone: '' },
    { key: 'status.in_progress', value: stats.data?.in_progress, tone: 'text-status-progress' },
    { key: 'account.completed', value: stats.data?.completed, tone: 'text-status-completed' },
  ];

  return (
    <Page>
      <h1 className="mb-xl text-h1 font-bold">{t('account.title')}</h1>
      <div className="flex flex-col gap-lg">
        <Card className="flex items-center gap-lg p-lg">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-title font-bold text-on-primary">
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-h2 font-bold">{user.name}</p>
            <div className="mt-xs flex flex-wrap items-center gap-sm">
              <span className="rounded-full bg-secondary px-md py-[2px] text-caption font-semibold text-on-secondary">{t(`roles.${user.role}`)}</span>
              <span className="ltr text-caption text-on-surface-variant">@{user.username}</span>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-3 gap-md">
          {tiles.map(tile => (
            <Card key={tile.key} className="flex flex-col items-center gap-xs p-md text-center">
              <span className={`ltr text-h1 font-bold ${tile.tone}`}>{tile.value ?? '–'}</span>
              <span className="text-caption text-on-surface-variant">{t(tile.key)}</span>
            </Card>
          ))}
        </div>

        <Card as="ul" className="divide-y divide-outline">
          <li>
            <button type="button" onClick={() => setPasswordOpen(true)} className="flex min-h-14 w-full items-center gap-md px-lg text-start text-label font-semibold hover:bg-surface">
              <Icon name="lock_reset" className="text-on-surface-variant" size={24} />
              <span className="flex-1">{t('account.changePassword')}</span>
              <Icon name={forwardIcon(dir)} className="text-on-surface-variant" />
            </button>
          </li>
          <li className="flex min-h-14 flex-wrap items-center gap-md px-lg py-sm">
            <Icon name="language" className="text-on-surface-variant" size={24} />
            <span className="flex-1 text-label font-semibold">{t('account.language')}</span>
            <LanguageSwitch />
          </li>
          {isAdmin && (
            <li>
              <Link to="/docs" className="flex min-h-14 items-center gap-md px-lg text-label font-semibold hover:bg-surface">
                <Icon name="menu_book" className="text-on-surface-variant" size={24} />
                <span className="flex-1">{t('account.docs')}</span>
                <Icon name={forwardIcon(dir)} className="text-on-surface-variant" />
              </Link>
            </li>
          )}
          <li className="flex min-h-14 items-center gap-md px-lg">
            <Icon name="info" className="text-on-surface-variant" size={24} />
            <span className="flex-1 text-label font-semibold">{t('account.version')}</span>
            <span className="ltr text-caption text-on-surface-variant">v{VERSION}</span>
          </li>
        </Card>

        <Button variant="destructive" icon="logout" onClick={logout}>
          {t('account.logout')}
        </Button>
      </div>

      <ChangePasswordDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </Page>
  );
}

function ChangePasswordDialog({ open, onClose }) {
  const { changePassword } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  function close() {
    setForm({ current_password: '', new_password: '', confirm: '' });
    setErrors({});
    setFormError(null);
    onClose();
  }

  async function submit(e) {
    e.preventDefault();
    const found = {};
    if (!form.current_password) found.current_password = t('account.currentRequired');
    if (form.new_password.length < 6) found.new_password = t('account.newTooShort');
    if (form.confirm !== form.new_password) found.confirm = t('account.mismatch');
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await changePassword({ current_password: form.current_password, new_password: form.new_password });
      toast.success(t('account.passwordChanged'));
      close();
    } catch (err) {
      if (err.code === 'WRONG_CURRENT_PASSWORD') setErrors({ current_password: err.message });
      else {
        setErrors(err.fieldErrors ?? {});
        setFormError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  const bind = name => ({ value: form[name], onChange: e => setForm({ ...form, [name]: e.target.value }), error: errors[name] });

  return (
    <Dialog open={open} title={t('account.changePassword')} onClose={saving ? undefined : close}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-lg">
        {formError && <Alert>{formError}</Alert>}
        <PasswordField label={t('account.currentPassword')} required autoComplete="current-password" {...bind('current_password')} />
        <PasswordField label={t('account.newPassword')} required autoComplete="new-password" hint={t('account.passwordHint')} {...bind('new_password')} />
        <PasswordField label={t('account.confirmPassword')} required autoComplete="new-password" {...bind('confirm')} />
        <p className="text-caption text-on-surface-variant">{t('account.otherDevices')}</p>
        <div className="flex flex-wrap justify-end gap-sm">
          <Button variant="secondary" onClick={close} disabled={saving}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={saving} icon="check">
            {t('common.save')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
