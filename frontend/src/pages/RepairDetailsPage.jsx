import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import Button from '../components/Button.jsx';
import Card, { CardTitle } from '../components/Card.jsx';
import Icon from '../components/Icon.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Alert from '../components/Alert.jsx';
import ItemCard, { ItemFormDialog } from '../components/ItemCard.jsx';
import OrderFields, { checkOrder, orderBody } from '../components/OrderFields.jsx';
import { ConfirmDialog } from '../components/Dialog.jsx';
import { ErrorState, Skeleton } from '../components/EmptyState.jsx';
import { TopBar } from '../components/Layout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { repairsApi, settingsApi } from '../services/endpoints.js';
import { cache, forgetLists, keys, rememberOrder } from '../services/cache.js';
import { formatDate } from '../utils/format.js';
import { displayPhone, localDigits, whatsappLink } from '../utils/phone.js';
import { canChangeStatus, canDeleteOrder, canEditOrder, canReopen, completeBlockReason } from '../utils/permissions.js';
import { reportSummary, shareText } from '../utils/report.js';

export default function RepairDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: order, error, loading, reload, setData } = useAsync(() => repairsApi.get(id), [id], {
    cacheKey: keys.order(id),
  });

  const [editing, setEditing] = useState(false);
  const [itemDialog, setItemDialog] = useState(null); // null | { item?: object }
  const [confirm, setConfirm] = useState(null); // { kind, item? }
  const [busy, setBusy] = useState(null); // اسم الإجراء الجاري

  if (loading && !order) return <DetailsSkeleton title={t('details.title')} />;
  // طلب حُذف أو لم يعد مسموحاً: الخطأ يغلب النسخة المحفوظة
  const gone = error?.status === 404 || error?.status === 403;
  if (error && (!order || gone)) {
    return (
      <>
        <TopBar title={t('details.title')} />
        <main className="mx-auto max-w-page px-lg py-2xl">
          <ErrorState error={error} onRetry={error.status === 404 || error.status === 403 ? undefined : reload} retryLabel={t('common.retry')} />
        </main>
      </>
    );
  }

  const editable = canEditOrder(user, order);
  const statusChangeable = canChangeStatus(user, order);
  const blockReason = completeBlockReason(order);

  /** يحدّث الصفحة ونسخة الطلب في القوائم المحفوظة، فيظهر التعديل فور الرجوع إليها */
  const save = updated => {
    setData(updated);
    rememberOrder(updated);
  };

  /** ينفّذ إجراءً على الطلب ويحدّث الصفحة من الرد */
  async function run(name, action, successKey) {
    setBusy(name);
    try {
      const updated = await action();
      if (updated && name !== 'deleteOrder') save(updated);
      if (successKey) toast.success(t(successKey));
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusy(null);
      setConfirm(null);
    }
  }

  // البنود تغيّر الطلب كله (العدد والتحديث): نعيد جلبه
  const refresh = () => repairsApi.get(id).then(save);

  async function share() {
    const text = shareText(order, t, lang);
    if (navigator.share) {
      try {
        await navigator.share({ title: order.repair_number, text });
      } catch {
        // ألغى المستخدم المشاركة
      }
    } else {
      await navigator.clipboard?.writeText(text);
      toast.success(t('details.copied'));
    }
  }

  async function openWhatsapp() {
    const settings = await settingsApi.get().catch(() => null);
    window.open(whatsappLink(order.whatsapp_number, reportSummary(order, settings, t, lang)), '_blank', 'noopener');
  }

  return (
    <>
      <TopBar title={t('details.title')} />
      <main className="mx-auto flex w-full max-w-page flex-col gap-lg px-lg py-2xl">
        {/* الرأس */}
        <Card className="flex flex-col gap-md p-lg">
          <div className="flex items-start justify-between gap-md">
            <div>
              <p className="text-caption text-on-surface-variant">{t('orders.number')}</p>
              <p className="ltr text-h2 font-bold">{order.repair_number}</p>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <dl className="grid grid-cols-2 gap-md border-t border-outline pt-md text-label">
            <Meta label={t('details.createdAt')} value={formatDate(order.created_at, lang)} />
            <Meta label={t('details.mechanic')} value={order.created_by_name} />
            {order.closed_by_name && (
              <Meta label={t(order.status === 'cancelled' ? 'details.cancelledBy' : 'details.completedBy')} value={order.closed_by_name} />
            )}
            <Meta label={t('details.updatedAt')} value={formatDate(order.updated_at, lang)} />
          </dl>
        </Card>

        {/* المركبة والمالك */}
        <Card className="flex flex-col gap-lg p-lg">
          <CardTitle
            icon={<Icon name="directions_car" className="text-secondary" />}
            action={
              editable && !editing && (
                <Button variant="secondary" icon="edit" className="min-h-10 px-md" onClick={() => setEditing(true)}>
                  {t('common.edit')}
                </Button>
              )
            }
          >
            {t('details.vehicleSection')}
          </CardTitle>
          {editing ? (
            <EditOrderForm
              order={order}
              onCancel={() => setEditing(false)}
              onSaved={updated => {
                save(updated);
                setEditing(false);
                toast.success(t('details.saved'));
              }}
            />
          ) : (
            <>
              <dl className="grid gap-md text-label sm:grid-cols-2">
                <Meta label={t('orderForm.name_car')} value={order.name_car} />
                <Meta label={t('orderForm.number_car')} value={<span className="ltr">{order.number_car}</span>} />
                <Meta label={t('orderForm.owner')} value={order.owner} />
                <Meta
                  label={t('orderForm.whatsapp_number')}
                  value={
                    <a
                      href={whatsappLink(order.whatsapp_number)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ltr inline-flex items-center gap-xs font-semibold text-status-completed underline-offset-4 hover:underline"
                    >
                      <Icon name="chat" size={18} />
                      {displayPhone(order.whatsapp_number)}
                    </a>
                  }
                />
              </dl>
              <div className="border-t border-outline pt-md">
                <p className="text-caption text-on-surface-variant">{t('orderForm.description')}</p>
                <p className="mt-xs text-body whitespace-pre-line">{order.description || t('details.noDescription')}</p>
              </div>
            </>
          )}
        </Card>

        {/* البنود */}
        <Card className="flex flex-col gap-lg p-lg">
          <CardTitle
            icon={<Icon name="build" className="text-secondary" />}
            action={
              editable && (
                <Button variant="secondary" icon="add" className="min-h-10 px-md" onClick={() => setItemDialog({})}>
                  {t('items.add')}
                </Button>
              )
            }
          >
            {t('items.sectionCount', { count: order.items.length, n: order.items.length })}
          </CardTitle>
          {order.items.length === 0 ? (
            <p className="rounded-md bg-surface p-lg text-center text-body text-on-surface-variant">{t('details.noItems')}</p>
          ) : (
            <ol className="flex flex-col gap-md">
              {order.items.map((item, index) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  index={index}
                  onEdit={editable ? () => setItemDialog({ item }) : undefined}
                  onDelete={editable ? () => setConfirm({ kind: 'deleteItem', item }) : undefined}
                />
              ))}
            </ol>
          )}
        </Card>

        {/* الحالة */}
        {(statusChangeable || canReopen(user, order)) && (
          <Card className="flex flex-col gap-md p-lg">
            <CardTitle icon={<Icon name="flag" className="text-secondary" />}>{t('details.statusSection')}</CardTitle>
            {statusChangeable && (
              <>
                {order.status === 'pending' && (
                  <Button
                    variant="secondary-filled"
                    icon="play_arrow"
                    loading={busy === 'start'}
                    disabled={Boolean(busy)}
                    onClick={() => run('start', () => repairsApi.update(order.id, { status: 'in_progress' }), 'details.started')}
                  >
                    {t('details.start')}
                  </Button>
                )}
                <Button
                  icon="task_alt"
                  loading={busy === 'complete'}
                  disabled={Boolean(busy) || Boolean(blockReason)}
                  aria-describedby={blockReason ? 'complete-reason' : undefined}
                  onClick={() => run('complete', () => repairsApi.complete(order.id), 'details.completed')}
                >
                  {t('details.complete')}
                </Button>
                {blockReason && (
                  <p id="complete-reason" className="flex items-center gap-xs text-caption text-status-draft">
                    <Icon name="info" size={16} />
                    {t(blockReason)}
                  </p>
                )}
                <Button variant="destructive" icon="cancel" disabled={Boolean(busy)} onClick={() => setConfirm({ kind: 'cancel' })}>
                  {t('details.cancelOrder')}
                </Button>
              </>
            )}
            {canReopen(user, order) && (
              <Button
                variant="secondary-filled"
                icon="replay"
                loading={busy === 'reopen'}
                disabled={Boolean(busy)}
                onClick={() => run('reopen', () => repairsApi.update(order.id, { status: 'in_progress' }), 'details.reopened')}
              >
                {t('details.reopen')}
              </Button>
            )}
          </Card>
        )}
        {!editable && !canReopen(user, order) && order.created_by === user.id && (
          <Alert tone="info">{t('details.closedForMechanic')}</Alert>
        )}

        {/* التقرير والمشاركة */}
        <div className="no-print flex flex-col gap-md">
          <Link
            to={`/repairs/${order.id}/report`}
            className="inline-flex min-h-12 items-center justify-center gap-sm rounded-md bg-primary px-xl text-button font-semibold text-on-primary transition hover:opacity-90 active:scale-[0.98]"
          >
            <Icon name="picture_as_pdf" className="text-gold" />
            {t('details.report')}
          </Link>
          <div className="grid grid-cols-3 gap-md">
            <Button variant="secondary" icon="share" className="px-sm" onClick={share}>
              {t('details.share')}
            </Button>
            <Button variant="secondary" icon="chat" className="px-sm" onClick={openWhatsapp}>
              {t('details.whatsapp')}
            </Button>
            <Button variant="secondary" icon="print" className="px-sm" onClick={() => navigate(`/repairs/${order.id}/report?print=1`)}>
              {t('details.print')}
            </Button>
          </div>
        </div>

        {canDeleteOrder(user) && (
          <Button variant="destructive" icon="delete" className="mt-lg" onClick={() => setConfirm({ kind: 'deleteOrder' })}>
            {t('details.deleteOrder')}
          </Button>
        )}
      </main>

      <ItemFormDialog
        open={Boolean(itemDialog)}
        initial={itemDialog?.item}
        onClose={() => setItemDialog(null)}
        onSubmit={async body => {
          if (itemDialog.item) await repairsApi.updateItem(order.id, itemDialog.item.id, body);
          else await repairsApi.addItem(order.id, body);
          await refresh();
          toast.success(t(itemDialog.item ? 'items.updated' : 'items.added'));
        }}
      />

      <ConfirmDialog
        open={confirm?.kind === 'deleteItem'}
        title={t('items.deleteTitle')}
        message={t('items.deleteMessage', { name: confirm?.item?.item ?? '' })}
        confirmLabel={t('common.delete')}
        loading={busy === 'deleteItem'}
        onClose={() => setConfirm(null)}
        onConfirm={() =>
          run(
            'deleteItem',
            async () => {
              await repairsApi.removeItem(order.id, confirm.item.id);
              await refresh();
            },
            'items.deleted'
          )
        }
      />
      <ConfirmDialog
        open={confirm?.kind === 'cancel'}
        title={t('details.cancelTitle')}
        message={t(user.role === 'admin' ? 'details.cancelMessageAdmin' : 'details.cancelMessage')}
        confirmLabel={t('details.cancelOrder')}
        loading={busy === 'cancel'}
        onClose={() => setConfirm(null)}
        onConfirm={() => run('cancel', () => repairsApi.update(order.id, { status: 'cancelled' }), 'details.cancelled')}
      />
      <ConfirmDialog
        open={confirm?.kind === 'deleteOrder'}
        title={t('details.deleteTitle')}
        message={t('details.deleteMessage', { number: order.repair_number })}
        confirmLabel={t('common.delete')}
        loading={busy === 'deleteOrder'}
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          const ok = await run('deleteOrder', () => repairsApi.remove(order.id), 'details.deleted');
          if (ok) {
            cache.drop(keys.order(order.id));
            forgetLists();
            navigate('/', { replace: true });
          }
        }}
      />
    </>
  );
}

function Meta({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption text-on-surface-variant">{label}</dt>
      <dd className="mt-[2px] font-semibold break-words text-on-surface">{value}</dd>
    </div>
  );
}

function EditOrderForm({ order, onCancel, onSaved }) {
  const { t } = useI18n();
  const [values, setValues] = useState({
    name_car: order.name_car,
    number_car: order.number_car,
    owner: order.owner,
    whatsapp_number: localDigits(order.whatsapp_number),
    description: order.description ?? '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const found = checkOrder(values, t);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    setFormError(null);
    try {
      onSaved(await repairsApi.update(order.id, orderBody(values)));
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-lg">
      {formError && <Alert>{formError}</Alert>}
      <OrderFields values={values} errors={errors} onChange={setValues} />
      <div className="flex gap-md">
        <Button type="submit" loading={saving} icon="save" className="flex-[2]">
          {t('common.save')}
        </Button>
        <Button variant="secondary" className="flex-1" onClick={onCancel} disabled={saving}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}

function DetailsSkeleton({ title }) {
  return (
    <>
      <TopBar title={title} />
      <main className="mx-auto flex max-w-page flex-col gap-lg px-lg py-2xl" aria-busy="true">
        <Skeleton className="h-32" />
        <Skeleton className="h-48" />
        <Skeleton className="h-40" />
      </main>
    </>
  );
}
