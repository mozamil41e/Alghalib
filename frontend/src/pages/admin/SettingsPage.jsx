import { useEffect, useState } from 'react';
import Alert from '../../components/Alert.jsx';
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import { ErrorState, Skeleton } from '../../components/EmptyState.jsx';
import { TextField } from '../../components/Field.jsx';
import { Page } from '../../components/Layout.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { settingsApi } from '../../services/endpoints.js';

/** بيانات الورشة التي تظهر في رأس التقرير */
export default function SettingsPage() {
  const { t } = useI18n();
  const toast = useToast();
  const { data, error, loading, reload, setData } = useAsync(() => settingsApi.get(), []);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm({ name: data.name, address: data.address ?? '', phone: data.phone ?? '' });
  }, [data]);

  async function submit(e) {
    e.preventDefault();
    if ([...form.name.trim()].length < 2) {
      setErrors({ name: t('settings.nameRequired') });
      return;
    }
    setSaving(true);
    setErrors({});
    setFormError(null);
    try {
      const updated = await settingsApi.update({ name: form.name.trim(), address: form.address.trim() || null, phone: form.phone.trim() || null });
      setData(updated);
      toast.success(t('settings.saved'));
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const bind = name => ({ value: form[name], onChange: e => setForm({ ...form, [name]: e.target.value }), error: errors[name] });

  return (
    <Page>
      <h1 className="text-h1 font-bold">{t('settings.title')}</h1>
      <p className="mb-2xl text-body text-on-surface-variant">{t('settings.subtitle')}</p>
      {error ? (
        <ErrorState error={error} onRetry={reload} retryLabel={t('common.retry')} />
      ) : loading || !form ? (
        <Skeleton className="h-80" />
      ) : (
        <Card as="form" onSubmit={submit} noValidate className="flex flex-col gap-lg p-lg">
          {formError && <Alert>{formError}</Alert>}
          <TextField label={t('settings.name')} required maxLength={100} {...bind('name')} />
          <TextField label={t('settings.address')} maxLength={200} {...bind('address')} />
          <TextField label={t('settings.phone')} ltr maxLength={30} inputMode="tel" placeholder="+966 11 234 5678" {...bind('phone')} />
          <Button type="submit" loading={saving} icon="save">
            {t('common.save')}
          </Button>
        </Card>
      )}
    </Page>
  );
}
