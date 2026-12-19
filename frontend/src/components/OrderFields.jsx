import { PhoneField, TextArea, TextField } from './Field.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { phoneInput } from '../utils/phone.js';

export const emptyOrder = { name_car: '', number_car: '', owner: '', whatsapp_number: '', description: '' };

/** تحقق سريع قبل الإرسال (الخادم يتحقق أيضاً). يرجع { field: message } */
export function checkOrder(values, t) {
  const errors = {};
  const len = s => [...s.trim()].length;
  if (len(values.name_car) < 2) errors.name_car = t('orderForm.errors.name_car');
  if (len(values.number_car) < 2) errors.number_car = t('orderForm.errors.number_car');
  if (len(values.owner) < 3) errors.owner = t('orderForm.errors.owner');
  if (!/^5\d{8}$/.test(phoneInput(values.whatsapp_number))) {
    errors.whatsapp_number = t('orderForm.errors.whatsapp_number');
  }
  return errors;
}

/** الجسم المرسل للـ API */
export function orderBody(values) {
  return {
    name_car: values.name_car.trim(),
    number_car: values.number_car.trim(),
    owner: values.owner.trim(),
    whatsapp_number: phoneInput(values.whatsapp_number),
    description: values.description.trim() || null,
  };
}

/** حقول بيانات المركبة والمالك */
export default function OrderFields({ values, errors = {}, onChange }) {
  const { t } = useI18n();
  const bind = name => ({ value: values[name], onChange: e => onChange({ ...values, [name]: e.target.value }), error: errors[name] });
  return (
    <>
      <TextField label={t('orderForm.name_car')} required maxLength={100} placeholder={t('orderForm.name_carPlaceholder')} {...bind('name_car')} />
      <TextField label={t('orderForm.number_car')} required maxLength={20} ltr placeholder="ABC 1234" {...bind('number_car')} />
      <TextField label={t('orderForm.owner')} required maxLength={100} autoComplete="off" {...bind('owner')} />
      <PhoneField
        label={t('orderForm.whatsapp_number')}
        required
        hint={t('orderForm.whatsappHint')}
        {...bind('whatsapp_number')}
        onChange={e => onChange({ ...values, whatsapp_number: phoneInput(e.target.value) })}
      />
      <TextArea label={t('orderForm.description')} maxLength={500} placeholder={t('orderForm.descriptionPlaceholder')} {...bind('description')} />
    </>
  );
}
