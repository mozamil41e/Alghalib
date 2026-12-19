# دليل إضافة ميزة جديدة إلى الغالب

هذا الدليل لمن يضيف ميزة إلى المشروع: صاحب المشروع أو أي مبرمج. يكفي معه ملف [README.md](../README.md) لتشغيل المشروع، وملفات [`.claude/skills/`](../.claude/skills/) لتفاصيل كل جزء.

## 1. صورة سريعة عن المشروع

| الجزء | المكان | التقنية |
|---|---|---|
| الخادم (الـ API) | `backend/` | Node.js وExpress وMySQL |
| الواجهة | `frontend/` | React وVite وTailwind |
| قاعدة البيانات | ترحيلات في `backend/src/database/migrations/` | MySQL محلياً، وMariaDB على Hostinger |
| الاختبارات | `backend/tests/` و`frontend/tests/` | Vitest |
| الفحص التلقائي (CI) | `.github/workflows/ci.yml` | GitHub Actions |
| النشر | تلقائي عند كل رفع إلى `master` | Hostinger |

**أهم قاعدة:** كل رفع إلى فرع `master` يُنشر على الموقع خلال دقيقة إلى ثلاث. لا تعمل على `master` مباشرة.

## 2. التجهيز (مرة واحدة على الجهاز)

1. ثبّت Node 22 أو أحدث، وMySQL 8 (أو MariaDB 10.6+)، وGit.
2. اتبع قسم "التشغيل محلياً" في [README.md](../README.md):
   - إنشاء القاعدتين `alghalib_dev` و`alghalib_test`؛
   - ملفا `backend/.env` و`backend/.env.test`؛
   - `npm install`؛
   - إنشاء مدير بـ `npm run create-admin -w backend -- --name "الاسم" --username admin`.

## 3. دورة كل ميزة

### أ. ابدأ فرعاً جديداً

```
git checkout master
git pull
git checkout -b feat/اسم-الميزة
```

الفرع لا يُنشر على الموقع، فتستطيع التجربة فيه بحرية.

### ب. شغّل التطبيق محلياً

في نافذتين:

```
npm run dev        ← الخادم
npm run dev:web    ← الواجهة على http://localhost:5173
```

### ج. اكتب الميزة

| نوع التعديل | المكان |
|---|---|
| شاشة جديدة | `frontend/src/pages/` وسطر لمسارها في `frontend/src/App.jsx` |
| مكوّن يتكرر (زر، بطاقة، حقل) | `frontend/src/components/` |
| نص يظهر للمستخدم | `frontend/src/i18n/ar.json` و`en.json`، **والاثنان معاً دائماً** |
| استدعاء مسار API من الواجهة | `frontend/src/services/endpoints.js`، والصفحات لا تستعمل axios مباشرة |
| مسار API جديد | `backend/src/modules/<الوحدة>/`: ملفات routes وcontroller وservice وvalidation |
| رسالة خطأ أو نجاح من الخادم | `backend/src/i18n/messages.js` بالعربية والإنجليزية |
| تغيير في قاعدة البيانات | **ترحيل جديد**، انظر القسم 4 |
| توثيق الـ API لتطبيق Flutter | `backend/src/modules/docs/api-reference.js`، ومنه تُبنى صفحة `/docs` وملف Postman |

### د. اختبر قبل الرفع

```
npm test           ← كل الاختبارات (الخادم والواجهة)
npm run lint       ← فحص الكود
npm run build      ← بناء الواجهة
```

لا تكمل إن فشل أي منها. وأضف اختباراً للميزة الجديدة بجانب الاختبارات المشابهة لها.

### هـ. ارفع الفرع وانتظر CI

```
git add .
git commit -m "feat: وصف قصير للميزة"
git push -u origin feat/اسم-الميزة
```

افتح صفحة المستودع على GitHub، ثم **Actions**، وانتظر أن تنجح كل الفحوص الستة:
- أربعة للخادم: Node 22 و24، على MySQL 8.4 وعلى MariaDB 12.3؛
- اثنان للواجهة: Node 22 و24.

### و. انشر

ادمج الفرع في `master` من GitHub عبر Pull Request، أو بهذه الأوامر:

```
git checkout master
git merge feat/اسم-الميزة
git push
```

بعد دقيقة إلى ثلاث:
1. افتح `/api/v1/health` على الموقع، وتأكد أن الرد فيه `"database":"up"`.
2. افتح الموقع وجرّب الميزة.
3. على الجوال: أغلق التطبيق من قائمة التطبيقات الأخيرة ثم افتحه، ليحمّل النسخة الجديدة.

## 4. تغيير قاعدة البيانات (الترحيلات)

الترحيلات تعمل تلقائياً عند تشغيل الخادم، محلياً وعلى Hostinger.

1. أنشئ ملفاً بالرقم التالي، مثلاً `backend/src/database/migrations/003-add-chassis-number.js`:

   ```js
   export const name = '003-add-chassis-number';

   export async function up(conn) {
     await conn.query('ALTER TABLE repair_orders ADD COLUMN chassis_number VARCHAR(17) NULL AFTER number_car');
   }
   ```

2. أضف سطره في `backend/src/database/migrations/index.js`:

   ```js
   import * as m003 from './003-add-chassis-number.js';
   export const migrations = [m001, m002, m003];
   ```

**قواعد الترحيلات:**
- **لا تعدّل ترحيلاً طُبِّق** على الموقع (`001` و`002` وما بعدهما). كل تغيير يكون ملفاً جديداً.
- اكتب SQL يعمل على MySQL وMariaDB معاً، فالـ CI يختبر الاثنين.
- العمود الجديد على جدول فيه بيانات يكون `NULL` أو له قيمة افتراضية (`DEFAULT`).
- **قبل نشر ترحيل يحذف شيئاً أو يغيّر بيانات موجودة:** صدّر نسخة احتياطية من phpMyAdmin.
- إن فشل ترحيل على الموقع، يرفض الخادم البدء. اقرأ السبب في سجل التطبيق في hPanel.

## 5. قواعد لا تتجاوزها

| القاعدة | السبب |
|---|---|
| لا ترفع `backend/.env` ولا `backend/.env.test` أبداً | فيهما كلمات المرور وسرّ الـ JWT |
| `npm test` يتصل تلقائياً بـ `alghalib_test` (من `backend/.env.test`)، فلا تغيّر `DB_NAME` فيه إلى قاعدة فيها بيانات | الاختبارات تمسح الجداول قبل كل اختبار، والخادم يرفض تشغيلها على قاعدة اسمها لا ينتهي بـ `_test`. أما تجربة التطبيق يدوياً (`npm run dev`) فتستعمل `backend/.env` وقاعدتك |
| أدوات بناء الواجهة في `dependencies` لا في `devDependencies` | Hostinger يثبّت بوضع الإنتاج ويتخطى حزم التطوير، فيفشل البناء |
| لا تغيّر أمر البناء ولا "الإعداد المسبق" في hPanel | الواجهة تُبنى تلقائياً بـ `postinstall` بعد `npm install` |
| تغيير شكل ردود الـ API يحتاج اتفاقاً مع مطوّر Flutter | تطبيقه يعتمد على أسماء الحقول وشكل الردود |
| كل نص بالعربية والإنجليزية | الواجهة والخادم يعرضان اللغتين، والاختبارات تتحقق من تطابق الملفين |
| بعد تعديل طلب في الواجهة استدعِ `rememberOrder(order)`، وبعد إنشاء أو حذف استدعِ `forgetLists()` | الواجهة تحفظ القوائم مؤقتاً، وهذا يُبقيها صحيحة (التفاصيل في `.claude/skills/react-frontend/SKILL.md`) |

## 6. إن فشل شيء

| المشكلة | ماذا تفعل |
|---|---|
| فشل اختبار محلياً | اقرأ رسالة الخطأ: فيها اسم الاختبار والسطر |
| فشل فحص في CI | GitHub ثم Actions ثم الفحص الأحمر، واقرأ الخطوة الفاشلة. إن فشلت خطوة تنزيل الكود (checkout) فهو خلل عارض في GitHub: اضغط "Re-run failed jobs" |
| فشل النشر على Hostinger | **الموقع يبقى على النسخة السابقة.** افتح hPanel ثم Deployments، واقرأ آخر الأسطر الحمراء |
| "Failed to clone the repository" في سجل النشر | خلل عارض في Hostinger: اضغط Redeploy دون أي تغيير |
| الموقع لا يعمل بعد النشر | ارجع إلى النسخة السابقة: `git revert HEAD` ثم `git push`. ثم أصلح على فرع |

## 7. مثال كامل: إضافة "رقم الهيكل" للطلب

1. **القاعدة:** الترحيل `003` في القسم 4 أعلاه.
2. **التحقق في الخادم:** في `backend/src/modules/repairs/repair.validation.js` أضف إلى الكائن `order`:
   ```js
   chassis_number: { type: 'string', max: 17, nullable: true },
   ```
3. **الحفظ:** في `backend/src/modules/repairs/repair.service.js`:
   - أضف `chassis_number` إلى `INSERT INTO repair_orders` في `createRepair`، مع قيمته `data.chassis_number ?? null`؛
   - وأضف `r.chassis_number` إلى `ORDER_COLUMNS` ليظهر في الردود؛
   - وأضف `'chassis_number'` إلى قائمة الأعمدة المسموح تعديلها في `updateRepair`، وهي السطر `for (const column of ['name_car', 'number_car', ...])`.
4. **النصوص في الخادم:** اسم الحقل في `backend/src/i18n/messages.js` (`fields.chassis_number`) بالعربية والإنجليزية، ليظهر في رسائل الخطأ.
5. **التوثيق:** أضف الحقل في `backend/src/modules/docs/api-reference.js`، وأخبر مطوّر Flutter.
6. **الواجهة:** في `frontend/src/components/OrderFields.jsx`:
   - أضف `chassis_number: ''` إلى `emptyOrder`؛
   - وأضفه إلى `orderBody`؛
   - وأضف حقل `TextField` له في النموذج.
   ثم اعرضه في تفاصيل الطلب `frontend/src/pages/RepairDetailsPage.jsx` وفي التقرير `ReportPage.jsx` إن أردت.
7. **نصوص الواجهة:** `orderForm.chassis_number` في `ar.json` و`en.json`.
8. **الاختبارات:**
   - في الخادم: إنشاء طلب برقم هيكل، ورفض رقم أطول من 17 حرفاً (`backend/tests/repairs.test.js`)؛
   - ثم `npm test` و`npm run lint` و`npm run build`.
9. **النشر:** فرع، ثم CI، ثم دمج في `master`، ثم فحص الموقع. الترحيل يعمل تلقائياً عند تشغيل الخادم.

## 8. الاستعانة بمبرمج أو بأداة ذكاء اصطناعي

أعطه في البداية هذه الملفات، ففيها كل قواعد المشروع والأخطاء التي وقعت من قبل:

- [README.md](../README.md): التشغيل والنشر؛
- هذا الدليل؛
- [`.claude/skills/`](../.claude/skills/): خمسة ملفات، هي:
  - `nodejs-backend`: الخادم؛
  - `mysql-database`: القاعدة؛
  - `react-frontend`: الواجهة؛
  - `ui-ux`: التصميم وألوانه ومكوّناته؛
  - `devops`: Hostinger والنشر.
