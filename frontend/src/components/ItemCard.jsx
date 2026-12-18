import { useEffect, useState } from 'react';
import { IconButton } from './Button.jsx';
import Button from './Button.jsx';
import Dialog from './Dialog.jsx';
import { TextArea, TextField } from './Field.jsx';
import { useI18n } from '../context/I18nContext.jsx';

/** بطاقة بند: عنوان ووصف، وأزرار تعديل وحذف عند السماح */
export default function ItemCard({ item, index, onEdit, onDelete }) {
  const { t } = useI18n();
  return (
    <li className="flex items-start gap-md rounded-lg border border-outline bg-surface-container p-lg">
      {index !== undefined && (
        <span className="ltr flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-caption font-semibold">{index + 1}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-title font-semibold break-words">{item.item}</p>
        {item.description && <p className="mt-xs text-body break-words whitespace-pre-line text-on-surface-variant">{item.description}</p>}
      </div>
      {(onEdit || onDelete) && (
        <div className="flex shrink-0 gap-xs">
          {onEdit && <IconButton size="sm" icon="edit" label={t('items.editNamed', { name: item.item })} onClick={onEdit} />}
          {onDelete && <IconButton size="sm" tone="danger" icon="delete" label={t('items.deleteNamed', { name: item.item })} onClick={onDelete} />}
        </div>
      )}
    </li>
  );
}

/** نافذة إضافة/تعديل بند. onSubmit يرجع Promise، وأخطاء الحقول تأتي من الخادم */
export function ItemFormDialog({ open, initial, onClose, onSubmit }) {
  const { t } = useI18n();
  const [item, setItem] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setItem(initial?.item ?? '');
      setDescription(initial?.description ?? '');
      setErrors({});
    }
  }, [open, initial]);

  async function submit(e) {
    e.preventDefault();
    const trimmed = item.trim();
    if ([...trimmed].length < 2) {
      setErrors({ item: t('items.titleTooShort') });
      return;
    }
    setSaving(true);
    try {
      await onSubmit({ item: trimmed, description: description.trim() || null });
      onClose();
    } catch (err) {
      setErrors(err?.fieldErrors && Object.keys(err.fieldErrors).length ? err.fieldErrors : { form: err?.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} title={initial ? t('items.editTitle') : t('items.addTitle')} onClose={saving ? undefined : onClose}>
      <form onSubmit={submit} className="flex flex-col gap-lg" noValidate>
        {errors.form && <p role="alert" className="text-label text-error">{errors.form}</p>}
        <TextField
          label={t('items.title')}
          required
          maxLength={200}
          value={item}
          onChange={e => setItem(e.target.value)}
          error={errors.item}
          placeholder={t('items.titlePlaceholder')}
        />
        <TextArea
          label={t('items.description')}
          maxLength={500}
          rows={3}
          value={description}
          onChange={e => setDescription(e.target.value)}
          error={errors.description}
        />
        <div className="flex flex-wrap justify-end gap-sm">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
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
