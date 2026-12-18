// مرجع الـ API: المصدر الوحيد لصفحة التوثيق (/docs في الواجهة) ولمجموعة Postman.
// أي تغيير في المسارات أو الحقول أو رموز الأخطاء يُحدَّث هنا (واختبار docs يتحقق من تطابق الرموز).
import { messages } from '../../i18n/messages.js';

const L = (ar, en) => ({ ar, en });

// ===== الحقول المشتركة =====
const f = (name, type, required, ar, en) => ({ name, type, required, note: L(ar, en) });

const ORDER_FIELDS = [
  f('name_car', 'string', true, 'اسم المركبة، 2–100 حرف', 'Vehicle name, 2–100 chars'),
  f('number_car', 'string', true, 'رقم اللوحة، 2–20 حرفاً', 'Plate number, 2–20 chars'),
  f('owner', 'string', true, 'اسم المالك، 3–100 حرف', 'Owner name, 3–100 chars'),
  f(
    'whatsapp_number',
    'string',
    true,
    'جوال سعودي: 5XXXXXXXX أو 05XXXXXXXX أو 9665XXXXXXXX أو +9665XXXXXXXX (تُقبل الأرقام العربية والمسافات)، ويُحفظ +9665XXXXXXXX',
    'Saudi mobile: 5XXXXXXXX, 05XXXXXXXX, 9665XXXXXXXX or +9665XXXXXXXX (Arabic digits and spaces accepted); stored as +9665XXXXXXXX'
  ),
  f('description', 'string|null', false, 'وصف المشكلة، حتى 500 حرف. null يمسحه', 'Problem description, up to 500 chars. null clears it'),
];

const ITEM_FIELDS = [
  f('item', 'string', true, 'عنوان البند، 2–200 حرف', 'Item title, 2–200 chars'),
  f('description', 'string|null', false, 'تفاصيل البند، حتى 500 حرف', 'Item details, up to 500 chars'),
];

// ===== أمثلة الردود =====
const USER = {
  id: 2,
  name: 'أحمد علي',
  username: 'ahmed',
  role: 'mechanic',
  is_active: true,
  created_at: '2026-12-18T09:00:00.000Z',
  updated_at: '2026-12-18T09:00:00.000Z',
};
const ITEM = {
  id: 7,
  repair_order_id: 15,
  item: 'تغيير زيت المحرك',
  description: 'زيت 5W-30',
  created_at: '2026-12-18T10:05:00.000Z',
};
const ORDER = {
  id: 15,
  repair_number: 'WS-2026-00015',
  name_car: 'تويوتا كامري 2020',
  number_car: 'أ ب ج 1234',
  owner: 'محمد أحمد',
  whatsapp_number: '+966551234567',
  description: 'صوت في المحرك',
  status: 'in_progress',
  created_by: 2,
  created_by_name: 'أحمد علي',
  closed_by: null,
  closed_by_name: null,
  items_count: 1,
  created_at: '2026-12-18T10:00:00.000Z',
  updated_at: '2026-12-18T10:05:00.000Z',
};
const SETTINGS = { name: 'الغالب', address: 'الرياض', phone: '+966 11 234 5678', updated_at: '2026-12-18T08:00:00.000Z' };

const ok = (data, meta) => ({ success: true, message: '...', data, ...(meta ? { meta } : {}) });

// ===== رموز الأخطاء وحالاتها =====
export const ERROR_STATUS = {
  VALIDATION_ERROR: 400,
  NO_FIELDS: 400,
  INVALID_ID: 400,
  INVALID_JSON: 400,
  BAD_REQUEST: 400,
  WRONG_CURRENT_PASSWORD: 400,
  VALUE_TOO_LONG: 400,
  INVALID_REFERENCE: 400,
  UNAUTHORIZED: 401,
  INVALID_TOKEN: 401,
  TOKEN_EXPIRED: 401,
  SESSION_REVOKED: 401,
  INVALID_CREDENTIALS: 401,
  ACCOUNT_DISABLED: 403,
  FORBIDDEN: 403,
  ROUTE_NOT_FOUND: 404,
  USER_NOT_FOUND: 404,
  REPAIR_NOT_FOUND: 404,
  ITEM_NOT_FOUND: 404,
  USERNAME_TAKEN: 409,
  SELF_DEACTIVATE: 409,
  SELF_ROLE_CHANGE: 409,
  LAST_ADMIN: 409,
  REPAIR_CLOSED: 409,
  REPAIR_NO_ITEMS: 409,
  REPAIR_ALREADY_COMPLETED: 409,
  REPAIR_CANCELLED: 409,
  REPAIR_LAST_ITEM: 409,
  DUPLICATE_VALUE: 409,
  IN_USE: 409,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  LOGIN_RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};

const FIELD_ERROR_CODES = ['REQUIRED', 'INVALID_TYPE', 'TOO_SHORT', 'TOO_LONG', 'INVALID_VALUE', 'INVALID_FORMAT', 'TOO_MANY'];

// ===== المسارات =====
const e = endpoint => ({ query: [], params: [], body: [], errors: [], ...endpoint });
const ID = f('id', 'integer', true, 'رقم الطلب', 'Order id');
const AUTH_ERRORS = ['UNAUTHORIZED', 'INVALID_TOKEN', 'TOKEN_EXPIRED', 'SESSION_REVOKED', 'ACCOUNT_DISABLED'];

const groups = [
  {
    id: 'health',
    title: L('الفحص', 'Health'),
    endpoints: [
      e({
        id: 'health',
        method: 'GET',
        path: '/health',
        access: 'public',
        title: L('حالة الخادم وقاعدة البيانات', 'Server and database status'),
        response: ok({ status: 'ok', database: 'up', version: '2.0.0', time: '2026-12-18T10:00:00.000Z' }),
        errors: ['SERVICE_UNAVAILABLE'],
      }),
    ],
  },
  {
    id: 'auth',
    title: L('الدخول والحساب', 'Authentication'),
    endpoints: [
      e({
        id: 'login',
        method: 'POST',
        path: '/auth/login',
        access: 'public',
        title: L('تسجيل الدخول', 'Sign in'),
        description: L(
          'يرجع توكن JWT يُرسل بعدها في الترويسة Authorization: Bearer <token>. 10 محاولات فاشلة لنفس الاسم من نفس العنوان تحجبه 15 دقيقة.',
          'Returns a JWT to send as Authorization: Bearer <token>. 10 failed attempts for one username from one address block it for 15 minutes.'
        ),
        body: [
          f('username', 'string', true, 'اسم المستخدم', 'Username'),
          f('password', 'string', true, 'كلمة المرور', 'Password'),
        ],
        example: { username: 'ahmed', password: 'secret123' },
        response: ok({ token: 'eyJhbGciOiJIUzI1NiIs...', user: USER }),
        errors: ['VALIDATION_ERROR', 'INVALID_CREDENTIALS', 'ACCOUNT_DISABLED', 'LOGIN_RATE_LIMITED'],
      }),
      e({
        id: 'me',
        method: 'GET',
        path: '/auth/me',
        access: 'user',
        title: L('المستخدم الحالي', 'Current user'),
        description: L('استعمله عند فتح التطبيق للتحقق من أن التوكن المحفوظ ما زال صالحاً.', 'Call it when the app opens to check the saved token.'),
        response: ok(USER),
        errors: AUTH_ERRORS,
      }),
      e({
        id: 'change-password',
        method: 'PATCH',
        path: '/auth/me/password',
        access: 'user',
        title: L('تغيير كلمة المرور', 'Change password'),
        description: L(
          'يُنهي كل الجلسات القديمة ويرجع توكناً جديداً: احفظه بدل القديم.',
          'Ends every older session and returns a new token: replace the saved one.'
        ),
        body: [
          f('current_password', 'string', true, 'كلمة المرور الحالية', 'Current password'),
          f('new_password', 'string', true, '6 أحرف على الأقل، وحتى 72 بايت', 'At least 6 characters, up to 72 bytes'),
        ],
        example: { current_password: 'secret123', new_password: 'newSecret456' },
        response: ok({ token: 'eyJhbGciOiJIUzI1NiIs...' }),
        errors: ['VALIDATION_ERROR', 'WRONG_CURRENT_PASSWORD', 'RATE_LIMITED', ...AUTH_ERRORS],
      }),
      e({
        id: 'register',
        method: 'POST',
        path: '/auth/register',
        access: 'admin',
        title: L('إنشاء مستخدم', 'Create user'),
        body: [
          f('name', 'string', true, 'الاسم، 3–100 حرف', 'Name, 3–100 chars'),
          f('username', 'string', true, '3–50 حرفاً: حروف إنجليزية وأرقام و . _ -', '3–50 chars: English letters, digits, . _ -'),
          f('password', 'string', true, '6 أحرف على الأقل، وحتى 72 بايت', 'At least 6 characters, up to 72 bytes'),
          f('role', 'string', false, 'admin أو mechanic (الافتراضي mechanic)', 'admin or mechanic (default mechanic)'),
        ],
        example: { name: 'أحمد علي', username: 'ahmed', password: 'secret123', role: 'mechanic' },
        response: ok(USER),
        errors: ['VALIDATION_ERROR', 'USERNAME_TAKEN', 'FORBIDDEN', ...AUTH_ERRORS],
      }),
    ],
  },
  {
    id: 'users',
    title: L('المستخدمون (للمدير)', 'Users (admin)'),
    endpoints: [
      e({
        id: 'users-list',
        method: 'GET',
        path: '/users',
        access: 'admin',
        title: L('كل المستخدمين', 'All users'),
        response: ok([USER], { count: 1 }),
        errors: ['FORBIDDEN', ...AUTH_ERRORS],
      }),
      e({
        id: 'users-get',
        method: 'GET',
        path: '/users/:id',
        access: 'admin',
        title: L('مستخدم واحد', 'One user'),
        params: [f('id', 'integer', true, 'رقم المستخدم', 'User id')],
        response: ok(USER),
        errors: ['INVALID_ID', 'USER_NOT_FOUND', 'FORBIDDEN', ...AUTH_ERRORS],
      }),
      e({
        id: 'users-update',
        method: 'PATCH',
        path: '/users/:id',
        access: 'admin',
        title: L('تعديل مستخدم', 'Update user'),
        description: L(
          'أرسل الحقول المراد تغييرها فقط. كلمة مرور جديدة أو تعطيل يُنهيان جلسات المستخدم. لا يغيّر المدير دوره ولا يعطّل نفسه.',
          'Send only the fields to change. A new password or deactivation ends the user’s sessions. An admin cannot change their own role or deactivate themselves.'
        ),
        params: [f('id', 'integer', true, 'رقم المستخدم', 'User id')],
        body: [
          f('name', 'string', false, '3–100 حرف', '3–100 chars'),
          f('username', 'string', false, '3–50 حرفاً', '3–50 chars'),
          f('password', 'string', false, '6 أحرف على الأقل', 'At least 6 characters'),
          f('role', 'string', false, 'admin أو mechanic', 'admin or mechanic'),
          f('is_active', 'boolean', false, 'true للتفعيل، false للتعطيل', 'true to activate, false to deactivate'),
        ],
        example: { name: 'أحمد علي', is_active: true },
        response: ok(USER),
        errors: [
          'VALIDATION_ERROR',
          'NO_FIELDS',
          'INVALID_ID',
          'USER_NOT_FOUND',
          'USERNAME_TAKEN',
          'SELF_DEACTIVATE',
          'SELF_ROLE_CHANGE',
          'LAST_ADMIN',
          'FORBIDDEN',
          ...AUTH_ERRORS,
        ],
      }),
      e({
        id: 'users-deactivate',
        method: 'DELETE',
        path: '/users/:id',
        access: 'admin',
        title: L('تعطيل مستخدم', 'Deactivate user'),
        description: L('تعطيل لا حذف: طلباته تبقى. يُعاد تفعيله بـ PATCH و is_active: true.', 'Deactivates, never deletes: their orders stay. Reactivate with PATCH is_active: true.'),
        params: [f('id', 'integer', true, 'رقم المستخدم', 'User id')],
        response: ok({ ...USER, is_active: false }),
        errors: ['INVALID_ID', 'USER_NOT_FOUND', 'SELF_DEACTIVATE', 'LAST_ADMIN', 'FORBIDDEN', ...AUTH_ERRORS],
      }),
    ],
  },
  {
    id: 'repairs',
    title: L('طلبات الإصلاح', 'Repair orders'),
    endpoints: [
      e({
        id: 'repairs-list',
        method: 'GET',
        path: '/repairs',
        access: 'user',
        title: L('قائمة الطلبات', 'List orders'),
        description: L(
          'الميكانيكي يرى طلباته فقط، والمدير يرى الكل. الأحدث أولاً.',
          'A mechanic sees only their own orders; an admin sees all. Newest first.'
        ),
        query: [
          f('status', 'string', false, 'pending | in_progress | completed | cancelled', 'pending | in_progress | completed | cancelled'),
          f('q', 'string', false, 'بحث في الرقم والمركبة واللوحة والمالك والواتساب', 'Search number, vehicle, plate, owner, WhatsApp'),
          f('page', 'integer', false, 'الصفحة (الافتراضي 1)', 'Page (default 1)'),
          f('limit', 'integer', false, 'عدد الصفوف 1–100 (الافتراضي 50)', 'Rows 1–100 (default 50)'),
        ],
        response: ok([ORDER], { count: 1, total: 1, page: 1, limit: 50, pages: 1 }),
        errors: ['VALIDATION_ERROR', ...AUTH_ERRORS],
      }),
      e({
        id: 'repairs-stats',
        method: 'GET',
        path: '/repairs/stats',
        access: 'user',
        title: L('عدد الطلبات حسب الحالة', 'Order counts by status'),
        response: ok({ total: 12, pending: 3, in_progress: 4, completed: 4, cancelled: 1 }),
        errors: AUTH_ERRORS,
      }),
      e({
        id: 'repairs-get',
        method: 'GET',
        path: '/repairs/:id',
        access: 'user',
        title: L('تفاصيل طلب مع بنوده', 'Order details with items'),
        params: [ID],
        response: ok({ ...ORDER, items: [ITEM] }),
        errors: ['INVALID_ID', 'REPAIR_NOT_FOUND', 'FORBIDDEN', ...AUTH_ERRORS],
      }),
      e({
        id: 'repairs-create',
        method: 'POST',
        path: '/repairs',
        access: 'user',
        title: L('إنشاء طلب', 'Create order'),
        description: L(
          'الرقم WS-YYYY-NNNNN يولّده الخادم. البنود اختيارية (حتى 50) وتُحفظ مع الطلب معاً.',
          'The server generates the WS-YYYY-NNNNN number. Items are optional (up to 50) and saved together with the order.'
        ),
        body: [...ORDER_FIELDS, f('items', 'array', false, 'قائمة { item, description? }', 'List of { item, description? }')],
        example: {
          name_car: 'تويوتا كامري 2020',
          number_car: 'أ ب ج 1234',
          owner: 'محمد أحمد',
          whatsapp_number: '0551234567',
          description: 'صوت في المحرك',
          items: [{ item: 'تغيير زيت المحرك', description: 'زيت 5W-30' }],
        },
        response: ok({ ...ORDER, status: 'pending', items: [ITEM] }),
        errors: ['VALIDATION_ERROR', ...AUTH_ERRORS],
      }),
      e({
        id: 'repairs-update',
        method: 'PATCH',
        path: '/repairs/:id',
        access: 'user',
        title: L('تعديل طلب أو تغيير حالته', 'Update order or status'),
        description: L(
          'الميكانيكي: طلبه فقط وما دام مفتوحاً (pending أو in_progress). completed يحتاج بنداً واحداً على الأقل. المدير: أي طلب، وإرجاعه إلى pending أو in_progress يعيد فتحه.',
          'Mechanic: own order only, while open (pending or in_progress). completed needs at least one item. Admin: any order; setting pending or in_progress reopens it.'
        ),
        params: [ID],
        body: [
          ...ORDER_FIELDS.map(x => ({ ...x, required: false })),
          f('status', 'string', false, 'pending | in_progress | completed | cancelled', 'pending | in_progress | completed | cancelled'),
        ],
        example: { status: 'in_progress' },
        response: ok({ ...ORDER, items: [ITEM] }),
        errors: [
          'VALIDATION_ERROR',
          'NO_FIELDS',
          'INVALID_ID',
          'REPAIR_NOT_FOUND',
          'FORBIDDEN',
          'REPAIR_CLOSED',
          'REPAIR_NO_ITEMS',
          'REPAIR_CANCELLED',
          ...AUTH_ERRORS,
        ],
      }),
      e({
        id: 'repairs-complete',
        method: 'PATCH',
        path: '/repairs/:id/complete',
        access: 'user',
        title: L('إكمال طلب', 'Complete order'),
        description: L('لصاحب الطلب أو المدير، ويحتاج بنداً واحداً على الأقل.', 'For the order’s creator or an admin; needs at least one item.'),
        params: [ID],
        response: ok({ ...ORDER, status: 'completed', closed_by: 2, closed_by_name: 'أحمد علي', items: [ITEM] }),
        errors: [
          'INVALID_ID',
          'REPAIR_NOT_FOUND',
          'FORBIDDEN',
          'REPAIR_NO_ITEMS',
          'REPAIR_ALREADY_COMPLETED',
          'REPAIR_CANCELLED',
          ...AUTH_ERRORS,
        ],
      }),
      e({
        id: 'repairs-delete',
        method: 'DELETE',
        path: '/repairs/:id',
        access: 'admin',
        title: L('حذف طلب', 'Delete order'),
        description: L('يحذف الطلب وبنوده نهائياً.', 'Deletes the order and its items permanently.'),
        params: [ID],
        response: ok({ id: 15, deleted: true }),
        errors: ['INVALID_ID', 'REPAIR_NOT_FOUND', 'FORBIDDEN', ...AUTH_ERRORS],
      }),
    ],
  },
  {
    id: 'items',
    title: L('بنود الطلب', 'Order items'),
    endpoints: [
      e({
        id: 'items-create',
        method: 'POST',
        path: '/repairs/:id/items',
        access: 'user',
        title: L('إضافة بند', 'Add item'),
        description: L('الميكانيكي على طلبه المفتوح فقط، والمدير على أي طلب.', 'Mechanic: own open order only. Admin: any order.'),
        params: [ID],
        body: ITEM_FIELDS,
        example: { item: 'تغيير زيت المحرك', description: 'زيت 5W-30' },
        response: ok(ITEM),
        errors: ['VALIDATION_ERROR', 'INVALID_ID', 'REPAIR_NOT_FOUND', 'FORBIDDEN', 'REPAIR_CLOSED', ...AUTH_ERRORS],
      }),
      e({
        id: 'items-update',
        method: 'PATCH',
        path: '/repairs/:id/items/:itemId',
        access: 'user',
        title: L('تعديل بند', 'Update item'),
        params: [ID, f('itemId', 'integer', true, 'رقم البند', 'Item id')],
        body: ITEM_FIELDS.map(x => ({ ...x, required: false })),
        example: { description: 'زيت 10W-40' },
        response: ok(ITEM),
        errors: [
          'VALIDATION_ERROR',
          'NO_FIELDS',
          'INVALID_ID',
          'REPAIR_NOT_FOUND',
          'ITEM_NOT_FOUND',
          'FORBIDDEN',
          'REPAIR_CLOSED',
          ...AUTH_ERRORS,
        ],
      }),
      e({
        id: 'items-delete',
        method: 'DELETE',
        path: '/repairs/:id/items/:itemId',
        access: 'user',
        title: L('حذف بند', 'Delete item'),
        description: L('الطلب المكتمل لا يبقى بلا بنود.', 'A completed order cannot lose its last item.'),
        params: [ID, f('itemId', 'integer', true, 'رقم البند', 'Item id')],
        response: ok({ id: 7, repair_order_id: 15, deleted: true }),
        errors: [
          'INVALID_ID',
          'REPAIR_NOT_FOUND',
          'ITEM_NOT_FOUND',
          'FORBIDDEN',
          'REPAIR_CLOSED',
          'REPAIR_LAST_ITEM',
          ...AUTH_ERRORS,
        ],
      }),
    ],
  },
  {
    id: 'settings',
    title: L('إعدادات الورشة', 'Workshop settings'),
    endpoints: [
      e({
        id: 'settings-get',
        method: 'GET',
        path: '/settings',
        access: 'user',
        title: L('بيانات الورشة (لرأس التقرير)', 'Workshop details (report header)'),
        response: ok(SETTINGS),
        errors: AUTH_ERRORS,
      }),
      e({
        id: 'settings-update',
        method: 'PATCH',
        path: '/settings',
        access: 'admin',
        title: L('تعديل بيانات الورشة', 'Update workshop details'),
        body: [
          f('name', 'string', false, '2–100 حرف', '2–100 chars'),
          f('address', 'string|null', false, 'حتى 200 حرف', 'Up to 200 chars'),
          f('phone', 'string|null', false, 'حتى 30: أرقام ومسافات و + - ( )', 'Up to 30: digits, spaces, + - ( )'),
        ],
        example: { name: 'الغالب', address: 'الرياض', phone: '+966 11 234 5678' },
        response: ok(SETTINGS),
        errors: ['VALIDATION_ERROR', 'NO_FIELDS', 'FORBIDDEN', ...AUTH_ERRORS],
      }),
    ],
  },
];

const guide = [
  {
    title: L('شكل الردود', 'Response shape'),
    points: [
      L('النجاح: { success: true, message, data, meta? }', 'Success: { success: true, message, data, meta? }'),
      L(
        'الخطأ: { success: false, status, code, message, errors? }، وعناصر errors هي { field, code, message } لأخطاء الحقول',
        'Error: { success: false, status, code, message, errors? }; errors items are { field, code, message } for field errors'
      ),
      L('اعتمد على code الثابت في منطق التطبيق، والرسالة للعرض فقط.', 'Branch on the stable code; the message is for display only.'),
      L('التواريخ بصيغة ISO 8601 بتوقيت UTC: حوّلها لتوقيت الجهاز عند العرض.', 'Dates are ISO 8601 in UTC: convert to local time for display.'),
    ],
  },
  {
    title: L('اللغة', 'Language'),
    points: [
      L(
        'أرسل Accept-Language: ar أو en في كل طلب. العربية افتراضية، والرد يحمل Content-Language.',
        'Send Accept-Language: ar or en with every request. Arabic is the default; the response carries Content-Language.'
      ),
    ],
  },
  {
    title: L('الدخول في تطبيق الجوال', 'Sign-in in the mobile app'),
    points: [
      L('POST /auth/login، ثم احفظ data.token في flutter_secure_storage (لا في SharedPreferences).', 'POST /auth/login, then keep data.token in flutter_secure_storage (not SharedPreferences).'),
      L('أرسل Authorization: Bearer <token> مع كل طلب محمي (مثلاً عبر interceptor في Dio).', 'Send Authorization: Bearer <token> with every protected request (e.g. a Dio interceptor).'),
      L('عند فتح التطبيق: GET /auth/me؛ إن نجح فالمستخدم داخل.', 'On app start: GET /auth/me; success means the user is signed in.'),
      L(
        'أي 401 (UNAUTHORIZED أو INVALID_TOKEN أو TOKEN_EXPIRED أو SESSION_REVOKED) أو 403 ACCOUNT_DISABLED: امسح التوكن وارجع لشاشة الدخول.',
        'Any 401 (UNAUTHORIZED, INVALID_TOKEN, TOKEN_EXPIRED, SESSION_REVOKED) or 403 ACCOUNT_DISABLED: delete the token and go back to sign-in.'
      ),
      L('بعد تغيير كلمة المرور احفظ التوكن الجديد من الرد.', 'After a password change, save the new token from the response.'),
      L('صلاحية التوكن 7 أيام افتراضياً.', 'Tokens last 7 days by default.'),
    ],
  },
  {
    title: L('قواعد العمل', 'Business rules'),
    points: [
      L('دوران فقط: admin وmechanic. لا أسعار في أي مكان.', 'Two roles only: admin and mechanic. No prices anywhere.'),
      L('الميكانيكي يرى ويعدّل طلباته فقط، والمدير يدير الكل.', 'A mechanic sees and edits only their own orders; an admin manages everything.'),
      L('لا يكتمل طلب بلا بند واحد على الأقل.', 'An order cannot be completed without at least one item.'),
      L(
        'المكتمل والملغى نهائيان للميكانيكي (REPAIR_CLOSED)، والمدير يعيد الفتح.',
        'Completed and cancelled are final for a mechanic (REPAIR_CLOSED); an admin can reopen.'
      ),
      L('واتساب العميل جوال سعودي يُحفظ +9665XXXXXXXX: افتحه بـ https://wa.me/9665XXXXXXXX', 'Customer WhatsApp is a Saudi mobile stored as +9665XXXXXXXX: open https://wa.me/9665XXXXXXXX'),
    ],
  },
];

/** المرجع كاملاً، مع جدول رموز الأخطاء ورسائلها باللغتين */
export function buildReference({ version, baseUrl }) {
  return {
    version,
    base_url: baseUrl,
    guide,
    groups,
    errors: Object.entries(ERROR_STATUS).map(([code, status]) => ({
      code,
      status,
      message: L(messages.ar[code], messages.en[code]),
    })),
    field_errors: FIELD_ERROR_CODES.map(code => ({
      code,
      message: L(messages.ar[`validation.${code}`], messages.en[`validation.${code}`]),
    })),
  };
}
