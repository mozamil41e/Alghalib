// ذاكرة مؤقتة للردود في الذاكرة فقط (لا تُحفظ على الجهاز): تعرض الصفحة آخر بيانات فوراً
// ثم تتحدّث في الخلفية. تُمسح مع كل تسجيل دخول أو خروج أو انتهاء جلسة (session.clear)،
// فلا يرى مستخدم على الجهاز نفسه بيانات من كان قبله.

const MAX_ENTRIES = 60; // صفحات وبحث وطلبات: الأقدم يُحذف أولاً
const store = new Map();

export const cache = {
  get(key) {
    return store.get(key);
  },

  set(key, data) {
    store.delete(key); // يعيده إلى آخر الترتيب: الأحدث استعمالاً يبقى
    store.set(key, data);
    if (store.size > MAX_ENTRIES) store.delete(store.keys().next().value);
  },

  /** يحذف كل مفتاح يبدأ بـ prefix */
  drop(prefix) {
    for (const key of store.keys()) if (key.startsWith(prefix)) store.delete(key); // الحذف أثناء المرور آمن في Map
  },

  clear() {
    store.clear();
  },
};

/** مفاتيح ثابتة حتى لا تتفرّق الأسماء بين الصفحات */
export const keys = {
  settings: 'settings',
  stats: 'repairs:stats',
  order: id => `repairs:order:${id}`,
  list: params => `repairs:list:${JSON.stringify(params)}`,
  lists: 'repairs:list:',
};

/**
 * بعد تعديل طلب: يحدّث نسخته المحفوظة وكل قائمة محفوظة يظهر فيها،
 * فيرى المستخدم الحالة الجديدة فور رجوعه إلى القائمة.
 */
export function rememberOrder(order) {
  cache.set(keys.order(order.id), order);
  for (const [key, value] of store) {
    if (!key.startsWith(keys.lists) || !value?.data?.some(o => o.id === order.id)) continue;
    // البطاقة تحتاج items_count: تفاصيل الطلب تحمل البنود نفسها
    const card = { ...order, items_count: order.items?.length ?? order.items_count };
    delete card.items;
    store.set(key, { ...value, data: value.data.map(o => (o.id === order.id ? { ...o, ...card } : o)) });
  }
  cache.drop(keys.stats);
}

/** طلب جديد أو محذوف: القوائم والعدّادات المحفوظة لم تعد صحيحة */
export function forgetLists() {
  cache.drop(keys.lists);
  cache.drop(keys.stats);
}
