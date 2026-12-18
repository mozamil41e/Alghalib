import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import Alert from '../../components/Alert.jsx';
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import { ConfirmDialog } from '../../components/Dialog.jsx';
import { ErrorState, Skeleton } from '../../components/EmptyState.jsx';
import { PasswordField, SelectField, TextField } from '../../components/Field.jsx';
import { TopBar } from '../../components/Layout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { authApi, usersApi } from '../../services/endpoints.js';

const USERNAME = /^[A-Za-z0-9._-]{3,50}$/;

/** إنشاء موظف (/admin/users/new) أو تعديله (/admin/users/:id) */
export default function UserFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const { user: me } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', username: '', password: '', role: 'mechanic' });
  const [original, setOriginal] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    if (isNew) return;
    usersApi
      .get(id)
      .then(u => {
        setOriginal(u);
        setForm({ name: u.name, username: u.username, password: '', role: u.role });
      })
      .catch(setLoadError);
  }, [id, isNew]);

  const isSelf = original?.id === me.id;
  const bind = name => ({ value: form[name], onChange: e => setForm({ ...form, [name]: e.target.value }), error: errors[name] });

  function check() {
    const found = {};
    if ([...form.name.trim()].length < 3) found.name = t('users.errors.name');
    if (!USERNAME.test(form.username.trim())) found.username = t('users.errors.username');
    if ((isNew || form.password) && form.password.length < 6) found.password = t('users.errors.password');
    return found;
  }

  async function submit(e) {
    e.preventDefault();
    const found = check();
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      if (isNew) {
        await authApi.register({ name: form.name.trim(), username: form.username.trim(), password: form.password, role: form.role });
        toast.success(t('users.created'));
      } else {
        const body = {};
        if (form.name.trim() !== original.name) body.name = form.name.trim();
        if (form.username.trim() !== original.username) body.username = form.username.trim();
        if (form.password) body.password = form.password;
        if (!isSelf && form.role !== original.role) body.role = form.role;
        if (Object.keys(body).length) await usersApi.update(id, body);
        toast.success(t('users.saved'));
      }
      navigate('/admin/users');
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      if (err.code === 'USERNAME_TAKEN') setErrors({ username: err.message });
      else setFormError(err.message);
      setSaving(false);
    }
  }

  async function setActive(active) {
    setToggling(true);
    try {
      const updated = active ? await usersApi.update(id, { is_active: true }) : await usersApi.deactivate(id);
      setOriginal(updated);
      toast.success(t(active ? 'users.activated' : 'users.deactivated'));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setToggling(false);
      setConfirmOff(false);
    }
  }

  const title = isNew ? t('users.newTitle') : t('users.editTitle');
  if (loadError) {
    return (
      <>
        <TopBar title={title} back="/admin/users" />
        <main className="mx-auto max-w-page px-lg py-2xl">
          <ErrorState error={loadError} />
        </main>
      </>
    );
  }

  return (
    <>
      <TopBar title={title} back="/admin/users" />
      <main className="mx-auto flex w-full max-w-page flex-col gap-lg px-lg py-2xl">
        {!isNew && !original ? (
          <Skeleton className="h-96" />
        ) : (
          <>
            <Card as="form" onSubmit={submit} noValidate className="flex flex-col gap-lg p-lg">
              {formError && <Alert>{formError}</Alert>}
              <TextField label={t('users.name')} required maxLength={100} {...bind('name')} />
              <TextField label={t('users.username')} required ltr maxLength={50} autoCapitalize="none" spellCheck={false} hint={t('users.usernameHint')} {...bind('username')} />
              <PasswordField
                label={isNew ? t('users.password') : t('users.newPassword')}
                required={isNew}
                autoComplete="new-password"
                hint={isNew ? t('account.passwordHint') : t('users.newPasswordHint')}
                {...bind('password')}
              />
              <SelectField label={t('users.role')} required disabled={isSelf} hint={isSelf ? t('users.selfRole') : undefined} {...bind('role')}>
                <option value="mechanic">{t('roles.mechanic')}</option>
                <option value="admin">{t('roles.admin')}</option>
              </SelectField>
              <Button type="submit" loading={saving} icon="save">
                {isNew ? t('users.create') : t('common.save')}
              </Button>
            </Card>

            {!isNew && !isSelf && (
              <Card className="flex flex-col gap-md p-lg">
                <p className="text-title font-semibold">{t('users.accountStatus')}</p>
                <p className="text-body text-on-surface-variant">{t(original.is_active ? 'users.activeText' : 'users.inactiveText')}</p>
                {original.is_active ? (
                  <Button variant="destructive" icon="person_off" onClick={() => setConfirmOff(true)}>
                    {t('users.deactivate')}
                  </Button>
                ) : (
                  <Button variant="secondary-filled" icon="person_check" loading={toggling} onClick={() => setActive(true)}>
                    {t('users.activate')}
                  </Button>
                )}
              </Card>
            )}
          </>
        )}
      </main>

      <ConfirmDialog
        open={confirmOff}
        title={t('users.deactivateTitle')}
        message={t('users.deactivateMessage', { name: original?.name ?? '' })}
        confirmLabel={t('users.deactivate')}
        loading={toggling}
        onClose={() => setConfirmOff(false)}
        onConfirm={() => setActive(false)}
      />
    </>
  );
}
