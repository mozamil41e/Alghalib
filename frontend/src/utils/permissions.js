// نفس قواعد الخادم، لإخفاء ما لا يستطيعه المستخدم (الخادم يفرضها على كل حال)

export const CLOSED = ['completed', 'cancelled'];
export const isClosed = order => CLOSED.includes(order.status);
export const isAdmin = user => user?.role === 'admin';
export const isOwner = (user, order) => order.created_by === user?.id;

/** تعديل البيانات والبنود: المدير دائماً، والميكانيكي على طلبه المفتوح */
export const canEditOrder = (user, order) => isAdmin(user) || (isOwner(user, order) && !isClosed(order));

/** بدء/إكمال/إلغاء: لصاحب الطلب أو المدير، والطلب مفتوح */
export const canChangeStatus = (user, order) => (isAdmin(user) || isOwner(user, order)) && !isClosed(order);

export const canReopen = (user, order) => isAdmin(user) && isClosed(order);
export const canDeleteOrder = user => isAdmin(user);

/** سبب تعطيل زر الإكمال (أو null) */
export const completeBlockReason = order => (order.items_count > 0 ? null : 'details.completeNeedsItem');
