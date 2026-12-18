// رسائل الـ API باللغتين. العميل (الويب وتطبيق Flutter) يعتمد على `code` الثابت، والرسالة للعرض فقط.
// كل مفتاح يجب أن يوجد في اللغتين (اختبار i18n يتحقق من ذلك).

const ar = {
  // ===== نجاح =====
  'health.ok': 'الخادم يعمل',
  'auth.login': 'تم تسجيل الدخول بنجاح',
  'auth.register': 'تم إنشاء المستخدم بنجاح',
  'auth.me': 'تم جلب بيانات المستخدم بنجاح',
  'auth.passwordChanged': 'تم تغيير كلمة المرور بنجاح',
  'users.list': 'تم جلب المستخدمين بنجاح',
  'users.get': 'تم جلب بيانات المستخدم بنجاح',
  'users.update': 'تم تحديث المستخدم بنجاح',
  'users.deactivate': 'تم تعطيل المستخدم بنجاح',
  'repairs.list': 'تم جلب طلبات الإصلاح بنجاح',
  'repairs.stats': 'تم جلب الإحصائيات بنجاح',
  'repairs.get': 'تم جلب طلب الإصلاح بنجاح',
  'repairs.create': 'تم إنشاء طلب الإصلاح بنجاح',
  'repairs.update': 'تم تحديث طلب الإصلاح بنجاح',
  'repairs.complete': 'تم إكمال طلب الإصلاح بنجاح',
  'repairs.delete': 'تم حذف طلب الإصلاح بنجاح',
  'items.create': 'تمت إضافة البند بنجاح',
  'items.update': 'تم تحديث البند بنجاح',
  'items.delete': 'تم حذف البند بنجاح',
  'settings.get': 'تم جلب إعدادات الورشة بنجاح',
  'settings.update': 'تم تحديث إعدادات الورشة بنجاح',
  'docs.get': 'تم جلب توثيق الـ API بنجاح',

  // ===== رموز الأخطاء =====
  VALIDATION_ERROR: 'بيانات غير صحيحة',
  NO_FIELDS: 'لا توجد بيانات للتعديل',
  INVALID_ID: 'المعرّف غير صالح',
  INVALID_JSON: 'صيغة JSON غير صحيحة',
  PAYLOAD_TOO_LARGE: 'حجم البيانات أكبر من المسموح',
  BAD_REQUEST: 'طلب غير صالح',
  UNAUTHORIZED: 'يجب تسجيل الدخول للوصول لهذا المورد',
  INVALID_TOKEN: 'رمز الدخول غير صالح',
  TOKEN_EXPIRED: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجدداً',
  SESSION_REVOKED: 'انتهت الجلسة لتغيّر بيانات الدخول. يرجى تسجيل الدخول مجدداً',
  INVALID_CREDENTIALS: 'اسم المستخدم أو كلمة المرور غير صحيحة',
  ACCOUNT_DISABLED: 'هذا الحساب معطّل. تواصل مع المدير',
  WRONG_CURRENT_PASSWORD: 'كلمة المرور الحالية غير صحيحة',
  FORBIDDEN: 'ليس لديك صلاحية للقيام بهذا الإجراء',
  ROUTE_NOT_FOUND: 'المسار غير موجود: {method} {path}',
  USER_NOT_FOUND: 'المستخدم غير موجود',
  USERNAME_TAKEN: 'اسم المستخدم مستخدم بالفعل',
  SELF_DEACTIVATE: 'لا يمكنك تعطيل حسابك الخاص',
  SELF_ROLE_CHANGE: 'لا يمكنك تغيير دورك بنفسك',
  LAST_ADMIN: 'لا يمكن تعطيل آخر مدير نشط أو تغيير دوره',
  REPAIR_NOT_FOUND: 'طلب الإصلاح غير موجود',
  REPAIR_CLOSED: 'الطلب مغلق (مكتمل أو ملغى)، ولا يعدّله إلا المدير',
  REPAIR_NO_ITEMS: 'لا يمكن إكمال طلب بدون بند واحد على الأقل',
  REPAIR_ALREADY_COMPLETED: 'الطلب مكتمل بالفعل',
  REPAIR_CANCELLED: 'لا يمكن إكمال طلب ملغى',
  REPAIR_LAST_ITEM: 'لا يمكن حذف آخر بند في طلب مكتمل',
  ITEM_NOT_FOUND: 'البند غير موجود في هذا الطلب',
  DUPLICATE_VALUE: 'القيمة مستخدمة بالفعل',
  VALUE_TOO_LONG: 'إحدى القيم أطول من المسموح',
  INVALID_REFERENCE: 'العنصر المرتبط غير موجود',
  IN_USE: 'لا يمكن الحذف لارتباطه ببيانات أخرى',
  RATE_LIMITED: 'لقد تجاوزت الحد المسموح من الطلبات. حاول بعد قليل',
  LOGIN_RATE_LIMITED: 'محاولات دخول فاشلة كثيرة. حاول بعد 15 دقيقة',
  SERVICE_UNAVAILABLE: 'قاعدة البيانات غير متاحة حالياً',
  INTERNAL_ERROR: 'حدث خطأ في السيرفر',

  // ===== أخطاء الحقول =====
  'validation.REQUIRED': 'حقل {field} مطلوب',
  'validation.INVALID_TYPE': 'حقل {field}: نوع القيمة غير صحيح',
  'validation.TOO_SHORT': 'حقل {field}: الحد الأدنى {min} أحرف',
  'validation.TOO_LONG': 'حقل {field}: الحد الأقصى {max} حرفاً',
  'validation.INVALID_VALUE': 'حقل {field} يجب أن يكون أحد: {allowed}',
  'validation.INVALID_FORMAT': 'حقل {field} بصيغة غير صحيحة',
  'validation.TOO_MANY': 'حقل {field}: الحد الأقصى {max}',
  'validation.password.TOO_LONG': 'كلمة المرور طويلة جداً: الحد الأقصى 72 بايت (72 حرفاً إنجليزياً أو 36 حرفاً عربياً)',
  'validation.new_password.TOO_LONG': 'كلمة المرور الجديدة طويلة جداً: الحد الأقصى 72 بايت (72 حرفاً إنجليزياً أو 36 حرفاً عربياً)',
  'validation.username.INVALID_FORMAT': 'اسم المستخدم: حروف إنجليزية وأرقام و . _ - فقط',
  'validation.whatsapp_number.INVALID_FORMAT': 'رقم الواتساب يجب أن يكون جوالاً سعودياً: 9 أرقام تبدأ بـ 5',
  'validation.phone.INVALID_FORMAT': 'رقم الهاتف: أرقام ومسافات و + - فقط',

  // ===== أسماء الحقول =====
  'fields.body': 'جسم الطلب',
  'fields.name': 'الاسم',
  'fields.username': 'اسم المستخدم',
  'fields.password': 'كلمة المرور',
  'fields.role': 'الدور',
  'fields.is_active': 'حالة الحساب',
  'fields.current_password': 'كلمة المرور الحالية',
  'fields.new_password': 'كلمة المرور الجديدة',
  'fields.name_car': 'اسم المركبة',
  'fields.number_car': 'رقم اللوحة',
  'fields.owner': 'اسم المالك',
  'fields.whatsapp_number': 'رقم الواتساب',
  'fields.description': 'الوصف',
  'fields.status': 'الحالة',
  'fields.items': 'البنود',
  'fields.item': 'البند',
  'fields.address': 'العنوان',
  'fields.phone': 'الهاتف',
  'fields.q': 'نص البحث',
};

const en = {
  'health.ok': 'Server is running',
  'auth.login': 'Signed in successfully',
  'auth.register': 'User created successfully',
  'auth.me': 'User fetched successfully',
  'auth.passwordChanged': 'Password changed successfully',
  'users.list': 'Users fetched successfully',
  'users.get': 'User fetched successfully',
  'users.update': 'User updated successfully',
  'users.deactivate': 'User deactivated successfully',
  'repairs.list': 'Repair orders fetched successfully',
  'repairs.stats': 'Statistics fetched successfully',
  'repairs.get': 'Repair order fetched successfully',
  'repairs.create': 'Repair order created successfully',
  'repairs.update': 'Repair order updated successfully',
  'repairs.complete': 'Repair order completed successfully',
  'repairs.delete': 'Repair order deleted successfully',
  'items.create': 'Item added successfully',
  'items.update': 'Item updated successfully',
  'items.delete': 'Item deleted successfully',
  'settings.get': 'Workshop settings fetched successfully',
  'settings.update': 'Workshop settings updated successfully',
  'docs.get': 'API documentation fetched successfully',

  VALIDATION_ERROR: 'Invalid data',
  NO_FIELDS: 'Nothing to update',
  INVALID_ID: 'Invalid id',
  INVALID_JSON: 'Malformed JSON body',
  PAYLOAD_TOO_LARGE: 'Request body is too large',
  BAD_REQUEST: 'Bad request',
  UNAUTHORIZED: 'You must sign in to access this resource',
  INVALID_TOKEN: 'Invalid token',
  TOKEN_EXPIRED: 'Your session has expired. Please sign in again',
  SESSION_REVOKED: 'Your session ended because your sign-in details changed. Please sign in again',
  INVALID_CREDENTIALS: 'Incorrect username or password',
  ACCOUNT_DISABLED: 'This account is disabled. Contact the administrator',
  WRONG_CURRENT_PASSWORD: 'Current password is incorrect',
  FORBIDDEN: 'You do not have permission to do this',
  ROUTE_NOT_FOUND: 'Route not found: {method} {path}',
  USER_NOT_FOUND: 'User not found',
  USERNAME_TAKEN: 'Username is already taken',
  SELF_DEACTIVATE: 'You cannot deactivate your own account',
  SELF_ROLE_CHANGE: 'You cannot change your own role',
  LAST_ADMIN: 'The last active admin cannot be deactivated or demoted',
  REPAIR_NOT_FOUND: 'Repair order not found',
  REPAIR_CLOSED: 'This order is closed (completed or cancelled); only an admin can change it',
  REPAIR_NO_ITEMS: 'An order cannot be completed without at least one item',
  REPAIR_ALREADY_COMPLETED: 'The order is already completed',
  REPAIR_CANCELLED: 'A cancelled order cannot be completed',
  REPAIR_LAST_ITEM: 'The last item of a completed order cannot be deleted',
  ITEM_NOT_FOUND: 'Item not found in this order',
  DUPLICATE_VALUE: 'This value is already in use',
  VALUE_TOO_LONG: 'A value is longer than allowed',
  INVALID_REFERENCE: 'The related record does not exist',
  IN_USE: 'Cannot delete: other records depend on it',
  RATE_LIMITED: 'Too many requests. Please try again shortly',
  LOGIN_RATE_LIMITED: 'Too many failed sign-in attempts. Try again in 15 minutes',
  SERVICE_UNAVAILABLE: 'The database is currently unavailable',
  INTERNAL_ERROR: 'Internal server error',

  'validation.REQUIRED': '{field} is required',
  'validation.INVALID_TYPE': '{field} has the wrong type',
  'validation.TOO_SHORT': '{field} must be at least {min} characters',
  'validation.TOO_LONG': '{field} must be at most {max} characters',
  'validation.INVALID_VALUE': '{field} must be one of: {allowed}',
  'validation.INVALID_FORMAT': '{field} has an invalid format',
  'validation.TOO_MANY': '{field}: at most {max}',
  'validation.password.TOO_LONG': 'Password is too long: at most 72 bytes (72 English or 36 Arabic characters)',
  'validation.new_password.TOO_LONG': 'New password is too long: at most 72 bytes (72 English or 36 Arabic characters)',
  'validation.username.INVALID_FORMAT': 'Username: English letters, digits and . _ - only',
  'validation.whatsapp_number.INVALID_FORMAT': 'WhatsApp number must be a Saudi mobile: 9 digits starting with 5',
  'validation.phone.INVALID_FORMAT': 'Phone: digits, spaces, + and - only',

  'fields.body': 'Request body',
  'fields.name': 'Name',
  'fields.username': 'Username',
  'fields.password': 'Password',
  'fields.role': 'Role',
  'fields.is_active': 'Account status',
  'fields.current_password': 'Current password',
  'fields.new_password': 'New password',
  'fields.name_car': 'Vehicle name',
  'fields.number_car': 'Plate number',
  'fields.owner': 'Owner name',
  'fields.whatsapp_number': 'WhatsApp number',
  'fields.description': 'Description',
  'fields.status': 'Status',
  'fields.items': 'Items',
  'fields.item': 'Item',
  'fields.address': 'Address',
  'fields.phone': 'Phone',
  'fields.q': 'Search text',
};

export const messages = { ar, en };
export const SUPPORTED_LANGUAGES = ['ar', 'en'];
export const DEFAULT_LANGUAGE = 'ar';

/** يختار اللغة من ترويسة Accept-Language (مثل "en-US,en;q=0.9")، والعربية افتراضياً */
export function pickLanguage(header) {
  if (!header || typeof header !== 'string') return DEFAULT_LANGUAGE;
  const tags = header
    .split(',')
    .map(part => {
      const [tag, ...rest] = part.trim().split(';');
      const q = rest.find(p => p.trim().startsWith('q='));
      return { lang: tag.trim().toLowerCase().split('-')[0], q: q ? Number(q.trim().slice(2)) : 1 };
    })
    .filter(x => x.lang && !Number.isNaN(x.q) && x.q > 0)
    .sort((a, b) => b.q - a.q);
  return tags.find(x => SUPPORTED_LANGUAGES.includes(x.lang))?.lang ?? DEFAULT_LANGUAGE;
}

/** يترجم مفتاحاً ويعوّض {param}. المفتاح الناقص يرجع إلى العربية ثم إلى المفتاح نفسه. */
export function t(lang, key, params = {}) {
  const template = messages[lang]?.[key] ?? messages[DEFAULT_LANGUAGE][key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name) => (params[name] ?? `{${name}}`).toString());
}

/** رسالة خطأ حقل: قالب خاص بالحقل إن وجد، وإلا القالب العام مع اسم الحقل المترجم */
export function fieldMessage(lang, { field, code, params = {} }) {
  const base = String(field).replace(/\[\d+\]/g, '').split('.').pop();
  const specific = `validation.${base}.${code}`;
  if (messages[lang]?.[specific] || messages[DEFAULT_LANGUAGE][specific]) return t(lang, specific, params);
  return t(lang, `validation.${code}`, { ...params, field: t(lang, `fields.${base}`) });
}
