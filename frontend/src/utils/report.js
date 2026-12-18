import { formatDate } from './format.js';

/** رسالة واتساب للعميل: ملخص الطلب ووصف المشكلة وبنوده */
export function reportSummary(order, settings, t, lang) {
  const lines = [
    t('report.whatsappGreeting', { owner: order.owner }),
    t('report.whatsappIntro', { car: order.name_car, plate: order.number_car }),
    '',
    `${t('orders.number')}: ${order.repair_number}`,
    `${t('details.statusSection')}: ${t(`status.${order.status}`)}`,
    `${t('details.createdAt')}: ${formatDate(order.created_at, lang, { time: false })}`,
  ];
  if (order.description?.trim()) {
    lines.push('', `${t('orderForm.description')}: ${order.description.trim()}`);
  }
  if (order.items.length) {
    lines.push('', `${t('items.section')}:`);
    order.items.forEach((item, i) => lines.push(`${i + 1}. ${item.item}${item.description ? ` — ${item.description}` : ''}`));
  }
  if (settings?.name) {
    lines.push('', settings.name + (settings.phone ? ` · ${settings.phone}` : ''));
  }
  return lines.join('\n');
}

/** نص المشاركة العامة */
export function shareText(order, t, lang) {
  return reportSummary(order, null, t, lang);
}
