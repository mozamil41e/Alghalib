import { useState } from 'react';
import { useNavigate } from 'react-router';
import Button from '../components/Button.jsx';
import Alert from '../components/Alert.jsx';
import Card, { CardTitle } from '../components/Card.jsx';
import Icon from '../components/Icon.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ItemCard, { ItemFormDialog } from '../components/ItemCard.jsx';
import OrderFields, { checkOrder, emptyOrder, orderBody } from '../components/OrderFields.jsx';
import { ReadOnlyField } from '../components/Field.jsx';
import { TopBar } from '../components/Layout.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { repairsApi } from '../services/endpoints.js';
import { forgetLists } from '../services/cache.js';

export default function RepairCreatePage() {
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState(emptyOrder);
  const [items, setItems] = useState([]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState(null); // { index } أو { index: null } للإضافة

  async function submit(e) {
    e.preventDefault();
    const found = checkOrder(values, t);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) {
      setFormError(t('orderForm.fixErrors'));
      return;
    }
    setSaving(true);
    try {
      const order = await repairsApi.create({ ...orderBody(values), items });
      forgetLists(); // الطلب الجديد يظهر أعلى القائمة عند الرجوع إليها
      toast.success(t('orderForm.created', { number: order.repair_number }));
      navigate(`/repairs/${order.id}`, { replace: true });
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.message);
      setSaving(false);
    }
  }

  const editing = dialog && dialog.index !== null ? items[dialog.index] : null;

  return (
    <>
      <TopBar title={t('orderForm.newTitle')} trailing={<StatusBadge status="pending" />} />
      <form onSubmit={submit} noValidate className="mx-auto flex w-full max-w-page flex-col gap-xl px-lg py-2xl pb-[120px]">
        {formError && <Alert>{formError}</Alert>}

        <Card className="flex flex-col gap-lg p-lg">
          <CardTitle icon={<Icon name="directions_car" className="text-secondary" />}>{t('orderForm.vehicleSection')}</CardTitle>
          <ReadOnlyField label={t('orders.number')} value={t('orderForm.autoNumber')} />
          <OrderFields values={values} errors={errors} onChange={setValues} />
        </Card>

        <Card className="flex flex-col gap-lg p-lg">
          <CardTitle
            icon={<Icon name="build" className="text-secondary" />}
            action={
              <Button variant="secondary" icon="add" className="min-h-10 px-md" onClick={() => setDialog({ index: null })} disabled={items.length >= 50}>
                {t('items.add')}
              </Button>
            }
          >
            {t('items.section')}
          </CardTitle>
          {errors.items && <p className="text-caption text-error">{errors.items}</p>}
          {items.length === 0 ? (
            <p className="rounded-md bg-surface p-lg text-center text-body text-on-surface-variant">{t('orderForm.noItemsYet')}</p>
          ) : (
            <ol className="flex flex-col gap-md">
              {items.map((item, index) => (
                <ItemCard
                  key={index}
                  item={item}
                  index={index}
                  onEdit={() => setDialog({ index })}
                  onDelete={() => setItems(list => list.filter((_, i) => i !== index))}
                />
              ))}
            </ol>
          )}
        </Card>

        <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-outline bg-surface-container px-lg py-md pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-page gap-md">
            <Button type="submit" loading={saving} icon="save" className="flex-[2]">
              {t('orderForm.save')}
            </Button>
            <Button variant="secondary" className="flex-1" onClick={() => navigate(-1)} disabled={saving}>
              {t('common.cancel')}
            </Button>
          </div>
        </div>
      </form>

      <ItemFormDialog
        open={Boolean(dialog)}
        initial={editing}
        onClose={() => setDialog(null)}
        onSubmit={async item => {
          setItems(list => (dialog.index === null ? [...list, item] : list.map((x, i) => (i === dialog.index ? item : x))));
        }}
      />
    </>
  );
}
